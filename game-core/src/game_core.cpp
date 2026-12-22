#include <algorithm>
#include <array>
#include <cstdint>
#include <numeric>
#include <random>
#include <vector>
#include <emscripten/bind.h>

namespace {
constexpr int kBellTarget = 2027;
constexpr int kMaxPairs = 12;

uint32_t safeSeed(uint32_t seed) {
  return seed == 0 ? 0x9e3779b9U : seed;
}
}

class BellGame {
 public:
  explicit BellGame(uint32_t seed = 1) : random_(safeSeed(seed)) {}

  int tap() {
    if (count_ >= kBellTarget) return 0;
    lastBonus_ = (random_() % 167U == 0U) ? 5 : 1;
    count_ = std::min(kBellTarget, count_ + lastBonus_);
    ++tapCount_;
    return lastBonus_;
  }

  void reset(uint32_t seed = 1) {
    random_.seed(safeSeed(seed));
    count_ = 0;
    tapCount_ = 0;
    lastBonus_ = 1;
  }

  int getCount() const { return count_; }
  int getTapCount() const { return tapCount_; }
  int getLastBonus() const { return lastBonus_; }
  bool isComplete() const { return count_ >= kBellTarget; }

 private:
  std::mt19937 random_;
  int count_ = 0;
  int tapCount_ = 0;
  int lastBonus_ = 1;
};

class MemoryGame {
 public:
  MemoryGame(uint32_t seed, int pairs, int cpuDifficulty)
      : random_(safeSeed(seed)),
        pairCount_(std::clamp(pairs, 2, kMaxPairs)),
        cpuDifficulty_(std::clamp(cpuDifficulty, 1, 3)) {
    reset(seed);
  }

  void reset(uint32_t seed) {
    random_.seed(safeSeed(seed));
    const int cardCount = pairCount_ * 2;
    deck_.resize(cardCount);
    for (int i = 0; i < cardCount; ++i) deck_[i] = i / 2;
    std::shuffle(deck_.begin(), deck_.end(), random_);
    matched_.assign(cardCount, false);
    known_[0].assign(cardCount, -1);
    known_[1].assign(cardCount, -1);
    first_ = -1;
    second_ = -1;
    currentPlayer_ = 0;
    turns_ = 0;
    matchedPairs_ = 0;
    waitingResolution_ = false;
    lastOutcome_ = 0;
  }

  // 1: first card, 2: pair, 3: mismatch, 4: completed, -1: invalid move.
  int choose(int player, int index) {
    if (isComplete() || waitingResolution_ || player != currentPlayer_) return -1;
    if (index < 0 || index >= static_cast<int>(deck_.size())) return -1;
    if (matched_[index] || index == first_) return -1;

    if (first_ < 0) {
      first_ = index;
      revealToBoth(index);
      lastOutcome_ = 1;
      return 1;
    }

    second_ = index;
    revealToBoth(index);
    ++turns_;

    if (deck_[first_] == deck_[second_]) {
      matched_[first_] = true;
      matched_[second_] = true;
      ++matchedPairs_;
      first_ = -1;
      second_ = -1;
      lastOutcome_ = isComplete() ? 4 : 2;
      return lastOutcome_;
    }

    waitingResolution_ = true;
    lastOutcome_ = 3;
    return 3;
  }

  int resolve() {
    if (waitingResolution_) {
      first_ = -1;
      second_ = -1;
      waitingResolution_ = false;
      currentPlayer_ = 1 - currentPlayer_;
    }
    return currentPlayer_;
  }

  // The CPU's choice is generated here, not in the TSX presentation layer.
  int cpuChoose() {
    if (isComplete() || currentPlayer_ != 1 || waitingResolution_) return -1;
    auto& memory = known_[1];

    const int forgetChance = cpuDifficulty_ == 1 ? 42 : (cpuDifficulty_ == 2 ? 15 : 0);
    for (int i = 0; i < static_cast<int>(memory.size()); ++i) {
      if (memory[i] >= 0 && (random_() % 100U) < static_cast<uint32_t>(forgetChance)) memory[i] = -1;
    }

    if (first_ >= 0) {
      const int wanted = deck_[first_];
      for (int i = 0; i < static_cast<int>(deck_.size()); ++i) {
        if (i != first_ && !matched_[i] && memory[i] == wanted) return i;
      }
      return randomUnmatched(first_);
    }

    if (cpuDifficulty_ >= 2) {
      for (int i = 0; i < static_cast<int>(deck_.size()); ++i) {
        if (matched_[i] || memory[i] < 0) continue;
        for (int j = i + 1; j < static_cast<int>(deck_.size()); ++j) {
          if (!matched_[j] && memory[j] == memory[i]) return i;
        }
      }
    }
    return randomUnmatched(-1);
  }

  int getCard(int index) const {
    if (index < 0 || index >= static_cast<int>(deck_.size())) return -1;
    return deck_[index];
  }

  bool isCardMatched(int index) const {
    return index >= 0 && index < static_cast<int>(matched_.size()) && matched_[index];
  }

  bool isCardOpen(int index) const { return index == first_ || index == second_; }
  int getCardCount() const { return static_cast<int>(deck_.size()); }
  int getCurrentPlayer() const { return currentPlayer_; }
  int getTurns() const { return turns_; }
  int getMatchedPairs() const { return matchedPairs_; }
  int getPairCount() const { return pairCount_; }
  int getFirstOpenCard() const { return first_; }
  int getSecondOpenCard() const { return second_; }
  int getLastOutcome() const { return lastOutcome_; }
  bool isWaitingResolution() const { return waitingResolution_; }
  bool isComplete() const { return matchedPairs_ == pairCount_; }

 private:
  void revealToBoth(int index) {
    known_[0][index] = deck_[index];
    known_[1][index] = deck_[index];
  }

  int randomUnmatched(int exclude) {
    std::vector<int> candidates;
    candidates.reserve(deck_.size());
    for (int i = 0; i < static_cast<int>(deck_.size()); ++i) {
      if (!matched_[i] && i != exclude) candidates.push_back(i);
    }
    if (candidates.empty()) return -1;
    return candidates[random_() % candidates.size()];
  }

  std::mt19937 random_;
  int pairCount_;
  int cpuDifficulty_;
  std::vector<int> deck_;
  std::vector<bool> matched_;
  std::array<std::vector<int>, 2> known_;
  int first_ = -1;
  int second_ = -1;
  int currentPlayer_ = 0;
  int turns_ = 0;
  int matchedPairs_ = 0;
  int lastOutcome_ = 0;
  bool waitingResolution_ = false;
};

EMSCRIPTEN_BINDINGS(kgp_game_core) {
  emscripten::class_<BellGame>("BellGame")
      .constructor<uint32_t>()
      .function("tap", &BellGame::tap)
      .function("reset", &BellGame::reset)
      .function("getCount", &BellGame::getCount)
      .function("getTapCount", &BellGame::getTapCount)
      .function("getLastBonus", &BellGame::getLastBonus)
      .function("isComplete", &BellGame::isComplete);

  emscripten::class_<MemoryGame>("MemoryGame")
      .constructor<uint32_t, int, int>()
      .function("reset", &MemoryGame::reset)
      .function("choose", &MemoryGame::choose)
      .function("resolve", &MemoryGame::resolve)
      .function("cpuChoose", &MemoryGame::cpuChoose)
      .function("getCard", &MemoryGame::getCard)
      .function("isCardMatched", &MemoryGame::isCardMatched)
      .function("isCardOpen", &MemoryGame::isCardOpen)
      .function("getCardCount", &MemoryGame::getCardCount)
      .function("getCurrentPlayer", &MemoryGame::getCurrentPlayer)
      .function("getTurns", &MemoryGame::getTurns)
      .function("getMatchedPairs", &MemoryGame::getMatchedPairs)
      .function("getPairCount", &MemoryGame::getPairCount)
      .function("getFirstOpenCard", &MemoryGame::getFirstOpenCard)
      .function("getSecondOpenCard", &MemoryGame::getSecondOpenCard)
      .function("getLastOutcome", &MemoryGame::getLastOutcome)
      .function("isWaitingResolution", &MemoryGame::isWaitingResolution)
      .function("isComplete", &MemoryGame::isComplete);
}

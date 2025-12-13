#!/usr/bin/env python3
"""
🚀 NOIZY Antigravity Module 🚀

Defy the laws of physics with Python!
Inspired by XKCD #353 and the original `import antigravity` easter egg.
"""

import random
import sys
import time

# The classic - uncomment to open XKCD #353
# import antigravity

ASCII_ART = r"""
                  *       .        *    .    *
        .    *        .        .   *       .      *
    *    _______________
        /               \   "I wrote 20 short programs in Python
       |    =========    |    yesterday. It was wonderful.
       |    | NOIZY |    |    Series of haiku feel so smooth."
       |    |  .ai  |    |
       |    =========    |         - Every Python Dev
        \_______________/
              |  |
             /|  |\    *  .   *
      *    .  |  |  .        .      *
   .       *  |  |     *  .     .       *
        .    /    \  .      *      .
    *       | ^  ^ |    .      *       .
           (| (oo) |)      *     .    *
      *     | \__/ |  .        .
   .    *   |______|     *   .      *
          __/      \__
         /   \    /   \
        /     \  /     \
    ~~~~~~~~~~~\/~~~~~~~~~~~
          FLOATING ON
        P Y T H O N ! ! !
"""

FLIGHT_QUOTES = [
    "I'm flying! This is Python! - XKCD #353",
    "Gravity is just a suggestion when you code in Python.",
    "Newton's laws? Never heard of them. I use Python.",
    "To infinity and beyond! (powered by Python)",
    "The only thing holding you down is not knowing Python.",
    "In Python we trust. In gravity we don't.",
    "pip install wings",
    "sudo apt-get remove gravity",
    "Pythonistas don't fall. They float with style.",
    "Exception: GravityNotFoundError - and that's a feature!",
]

ZEN_OF_ANTIGRAVITY = """
The Zen of Antigravity
-----------------------
Floating is better than falling.
Explicit wings are better than implicit ones.
Simple flight beats complex turbulence.
Up is better than down (usually).
In the face of gravity, refuse the temptation to fall.
There should be one obvious way to fly: Python.
Now is better than never (especially for takeoff).
If the implementation is hard to explain, add more thrust.
If the implementation is easy to explain, you're probably flying.
Namespaces are one honking great idea -- let's fly through more of those!
"""


def calculate_escape_velocity(planet_mass_kg: float = 5.972e24, planet_radius_m: float = 6.371e6) -> float:
    """
    Calculate escape velocity for a planet (default: Earth).
    With Python, you can ignore this completely.
    """
    G = 6.674e-11  # Gravitational constant
    return (2 * G * planet_mass_kg / planet_radius_m) ** 0.5


def fly(altitude: float = 1000) -> str:
    """Ascend to the specified altitude (in meters of pure joy)."""
    stages = ["🚶 Standing", "🏃 Running", "🦅 Gliding", "✈️  Soaring", "🚀 Flying", "🌟 Transcending"]
    stage_idx = min(int(altitude / 200), len(stages) - 1)
    return f"{stages[stage_idx]} at {altitude}m - {random.choice(FLIGHT_QUOTES)}"


def defy_gravity(intensity: int = 10) -> None:
    """
    Defy gravity with the specified intensity (1-10).
    Warning: May cause excessive happiness.
    """
    print("\n🌌 Initiating Antigravity Sequence... 🌌\n")

    for i in range(intensity):
        height = (i + 1) * 100
        symbols = "🎈" * (i + 1)
        print(f"  {symbols} Altitude: {height}m")
        time.sleep(0.1)

    print(f"\n  ✨ Maximum altitude reached: {intensity * 100}m ✨")
    print(f"  💫 {random.choice(FLIGHT_QUOTES)}\n")


def get_random_quote() -> str:
    """Return a random antigravity quote."""
    return random.choice(FLIGHT_QUOTES)


def print_zen() -> None:
    """Print the Zen of Antigravity."""
    print(ZEN_OF_ANTIGRAVITY)


def main() -> None:
    """Main entry point for antigravity adventures."""
    print(ASCII_ART)

    if len(sys.argv) > 1:
        command = sys.argv[1].lower()

        if command == "fly":
            altitude = float(sys.argv[2]) if len(sys.argv) > 2 else 1000
            print(fly(altitude))

        elif command == "defy":
            intensity = int(sys.argv[2]) if len(sys.argv) > 2 else 10
            defy_gravity(min(intensity, 10))

        elif command == "zen":
            print_zen()

        elif command == "quote":
            print(f"\n  💭 {get_random_quote()}\n")

        elif command == "escape":
            velocity = calculate_escape_velocity()
            print(f"\n  🌍 Earth's escape velocity: {velocity:.2f} m/s")
            print(f"  🐍 Python's escape velocity: ∞ (no limits!)\n")

        elif command == "xkcd":
            print("\n  🎨 Opening XKCD #353...\n")
            import antigravity  # noqa: F401

        else:
            print(f"  Unknown command: {command}")
            print("  Try: fly, defy, zen, quote, escape, xkcd")

    else:
        print("  Commands: fly [altitude] | defy [1-10] | zen | quote | escape | xkcd")
        print(f"\n  💭 {get_random_quote()}\n")


if __name__ == "__main__":
    main()

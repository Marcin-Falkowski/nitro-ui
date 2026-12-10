import sys

path = sys.argv[1]
with open(path) as f:
    src = f.read()

added = (
    "      // A view with no area draws nothing, and its frame is often not set yet. A TextView\n"
    "      // measured at width 0 puts one character on each line, which blocks for seconds on long text.\n"
    "      // A container with no area is still measured: its children can draw outside it, and only a\n"
    "      // measure lets Android lay them out again after they request it.\n"
    "      val hasChildren = child is ViewGroup && child.childCount > 0\n"
    "      if ((width == 0 || height == 0) && !hasChildren) continue\n"
)
layout_head = (
    "      // The frame, not the measured size: a view with no area and no children is not measured.\n"
    "      val width = (state.layoutFrame.width * state.density).roundToInt().coerceAtLeast(0)\n"
    "      val height = (state.layoutFrame.height * state.density).roundToInt().coerceAtLeast(0)\n"
    "      child.layout(x, y, x + width, y + height)\n"
)
layout_base = "      child.layout(x, y, x + child.measuredWidth, y + child.measuredHeight)\n"

for name, needle in (("measure skip", added), ("layout", layout_head)):
    count = src.count(needle)
    if count != 1:
        sys.exit(f"expected exactly one {name} block from the PR, found {count}")

src = src.replace(added, "").replace(layout_head, layout_base)
with open(path, "w") as f:
    f.write(src)
print("Reverted NitroViewGroup.kt to the base behaviour")

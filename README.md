# Recipes

## Add a recipe

In the `recipes` folder on github.com, choose **Add file → Create new file**, name it like `lemon-cake.md`, and commit. The file name becomes the address.

```markdown
---
title: Lemon Cake
category: Desserts
tags: [baking, citrus]
servings: 8
prep: 20 min
cook: 45 min
image: lemon-cake.jpg
---

Optional intro.

## Ingredients

- {200} g flour
- {1 1/2} tsp baking powder
- {1/2} cup sugar
- pinch of salt

## Steps

1. Zest and juice the {2} lemons.
2. Bake at 175°C for 45 minutes.
```

- Only `title` is required. Recipes without a `category` appear under "Other".
- Numbers in `{}` scale with the slider, anywhere on the page: `{3}`, `{2.5}`, `{1/2}`, `{1 1/2}`. Numbers without braces never change.
- With `servings`, the slider sets the number of servings. It can carry a unit, like `servings: 32 cookies` or `servings: 1 pie`, which the slider shows as "1 pie", "2 pies". Without it, the slider is a multiplier from ½× to 4×.
- `time` is shown as written (`time: "About 1 hr"`) on the home page and the recipe. Without it, the home page adds up `prep` and `cook`, which must then be in minutes (`90 min`, not `1 h 30 min`).
- Under `## Ingredients`, use `### Sauce`-style sub-headings to group items.
- Items under the `## Ingredients` heading get tick-off checkboxes.
- For a photo, upload it to `images/` and put its file name in `image`.

## Check the scaling maths

`node test.js`

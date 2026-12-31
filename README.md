# Recipes

## Add a recipe

In the `recipes` folder on github.com, choose **Add file → Create new file**, name it like `lemon-cake.md`, and commit. The file name becomes the address.

```markdown
---
title: Lemon Cake
category: Baking & desserts
tags: [oven]
servings: 8
time: 65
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

- Only `title` is required.
- `category` is the home page section: `Main dishes`, `Sides & sauces`, `Breakfast` or `Baking & desserts`. The section order is set by `sections` in `_config.yml`; a new category appears after those, and a recipe without one goes under "Other".
- `tags` are the filters. In use: `beef`, `chicken`, `fish`, `pork`, `vegetarian` (main ingredient); `oven`, `air fryer`, `tosti machine` (equipment). The rows are set by `tag_groups` in `_config.yml`; a new tag shows in an "Other" row until you add it to a group.
- Numbers in `{}` scale with the slider, anywhere on the page: `{3}`, `{2.5}`, `{1/2}`, `{1 1/2}`. Numbers without braces never change.
- With `servings`, the slider sets the number of servings. It can carry a unit, like `servings: 32 cookies` or `servings: 1 pie`, which the slider shows as "1 pie", "2 pies". Without it, the slider is a multiplier from ½× to 4×.
- `time` is the total time in minutes, as a plain number (`time: 75`). It is shown as "1 hr 15 min" and is what "Order by time" sorts on.
- Under `## Ingredients`, use `### Sauce`-style sub-headings to group items.
- Items under the `## Ingredients` heading get tick-off checkboxes.
- For a photo, upload it to `images/` and put its file name in `image`.

## Shopping list

On the home page, "Shopping list" lets you tick several recipes and generate their ingredients as one list. It adds up ingredients that have the same name, so write each ingredient line as:

`- {amount} unit name, notes (more notes)`

- One ingredient per line. Write `{1/2} tsp salt` and `{1/2} tsp black pepper` as two lines, not "salt and pepper".
- The name is everything up to the first comma or bracket, so put preparation after it: `{2} garlic cloves, minced`, `{500} g chicken thighs, boneless`.
- Units it understands: `g`, `kg`, `ml`, `l`, `tsp`, `tbsp`. Anything else is counted (`{2} onions`).
- Use the same name every time (`neutral oil`, `black pepper`, `chicken stock`, `heavy cream` for any slagroom). Size and prep words like large, fresh, grated or chopped are ignored when matching, and so is "light" (`light soy sauce` counts as `soy sauce`).
- A line with no amount (`Rice, to serve`) is listed by name only.
- A line containing `(from above)`, for something made earlier in the same recipe, is left off the list.
- An ingredient that links to another recipe, like `{1} [pie crust](pie-crust.html)`, is replaced by that recipe's ingredients, scaled to the amount asked for (1 crust from a recipe that makes 2 is half of it). Without an amount it counts as one full batch.

## Check the scaling maths

`node tests/site.js`

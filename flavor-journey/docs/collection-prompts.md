# 《寻味山河》收集物原画

三张图集由内置 Image Gen 独立生成，共 24 件。各行均从左往右读取。原始图集保留浅米白背景，方便比对轮廓与色彩。下表记录实际输出尺寸，文末保留输入时的尺寸提示。

| 图集 | 原始尺寸 | 排列 | 分列边界 x | 分行边界 y |
| --- | --- | --- | --- | --- |
| [食材](../assets/art/raw-food.png) | 1448 × 1086 | 4 列 3 行 | 0、362、714、1076、1448 | 0、365、710、1086 |
| [厨具](../assets/art/raw-tools.png) | 1536 × 1024 | 3 列 2 行 | 0、512、1024、1536 | 0、512、1024 |
| [成菜](../assets/art/raw-dishes.png) | 1536 × 1024 | 3 列 2 行 | 0、512、1024、1536 | 0、512、1024 |

建议按表中像素边界取图，左上角为原点，右侧及下侧边界不包含在内。食材图集的列界经人工复核，给螃蟹的左爪留了余量。

| 章次 | 食材甲 | 食材乙 | 厨具 | 成菜 |
| --- | --- | --- | --- | --- |
| 一 | 鲜红辣椒 | 生细面 | 竹柄漏勺 | 红油担担面 |
| 二 | 江鱼 | 青花椒 | 铁炒锅 | 花椒江鱼 |
| 三 | 莲藕 | 糯米 | 陶砂锅 | 糯米藕 |
| 四 | 鲜茶叶 | 香菇 | 石臼与杵 | 茶香焖菇 |
| 五 | 鲜虾 | 香葱 | 竹蒸笼 | 虾仁烧卖 |
| 六 | 螃蟹 | 金桂花 | 青瓷汤盅 | 桂花蟹酿橙 |

## 食材图集提示词

```text
Use case: stylized-concept
Asset type: A precision sprite atlas for an original Chinese culinary adventure role-playing game. High definition.
Landscape aspect 4:3 (2048x1536), TWELVE separated collectible ingredient icons in precisely 4 columns and 3 rows on a mathematical grid of twelve invisible equal-sized squares. Icon centers at x=12.5%,37.5%,62.5%,87.5% and y=16.7%,50%,83.3%.
Row 1, left to right: a cluster of three fresh scarlet chili peppers with green stems | a neatly bound sheaf of straight thin pale-gold uncooked noodles tied by a thin red cord | a single whole fresh blue-silver Chinese river carp reflecting turquoise, side view, head left, tail right | a single small leafy twig of fresh green Sichuan peppercorns in dense lime green clusters.
Row 2, left to right: a plump beige raw lotus root with a fresh cut face and two slices showing the characteristic holes | a blue and white rice bowl brimming with white glutinous rice grains | a fresh sprig of three vibrant tender green tea leaves and bud | a shallow woven basket full of brown shiitake mushrooms with star-cut caps.
Row 3, left to right: two whole plump fresh coral shrimp with heads and tails | a small tied bundle of long bright green scallions with visible white roots | a single whole mandarin-red Chinese crab with two raised claws seen from above | a tiny blue and white saucer with a mound of miniature golden osmanthus blossoms (small yellow star flowers).
Style: Gorgeous hand-inked vintage Japanese gourmet adventure anime on cels. Vibrant delicious jewel colors. Exquisite deliberate dark warm contour lines of varying thickness, crisp cel-shaded two-tone shadows on the items, painterly nuances, glossy specular highlights, legible graphic silhouettes, premium finished game illustration. Consistent three-quarter view from slightly above, soft golden light from the upper left. No characters.
Layout is crucial for slicing. Center each icon in its own invisible square cell and scale it to 74% of that cell with clear blank margins around each item. Absolutely nothing crossing any cell edge. Every item fully visible, all cells equally weighted. Flat solid off-white ivory background (#FFFAF0) edge to edge, completely clean, no texture, no gradient, no cast shadows. NO visible grid or borders, frames, tile patterns, labels, text, characters, watermarks, lettering, numbers, decorative effects, sparkles, stray leaves or extras. This is a sheet of isolated individually illustrated items only.
```

## 厨具图集提示词

```text
Use case: stylized-concept
Asset type: A precision sprite atlas for an original Chinese culinary adventure role-playing game. High definition.
Landscape aspect 3:2 (2304x1536), SIX separated collectible kitchenware icons in precisely 3 columns and 2 rows on a mathematical grid of six invisible equal-sized squares. Icon centers at x=16.7%,50%,83.3% and y=25%,75%. Each tool empty, without food.
Row 1, left to right: traditional Chinese round golden wire mesh spider skimmer with one diagonal bamboo handle | a seasoned deep black iron round bottom wok in three quarter view with a short dark wooden handle | rustic lidded Chinese terracotta clay casserole with two handles and a glazed dark brown knob on top.
Row 2, left to right: a chunky grey granite mortar with a stone pestle inside | round two-tiered golden honey bamboo dim sum steamer basket with a closed handwoven lattice lid | a refined small ornate pale jade-celadon porcelain soup tureen with curved ear handles, matching delicate lid with bead-shaped finial and subtle cloud motif.
Style: Gorgeous hand-inked vintage Japanese gourmet adventure anime on cels. Vibrant delicious jewel colors. Exquisite deliberate dark warm contour lines of varying thickness, crisp cel-shaded two-tone shadows on the items, painterly nuances, glossy specular highlights, legible graphic silhouettes, premium finished game illustration. Consistent three-quarter view from slightly above, soft golden light from the upper left. No characters.
Layout is crucial for slicing. Center each icon in its own invisible square cell and scale it to 74% of that cell with clear blank margins around each item. Absolutely nothing crossing any cell edge. Every item fully visible, all cells equally weighted. Flat solid off-white ivory background (#FFFAF0) edge to edge, completely clean, no texture, no gradient, no cast shadows. NO visible grid or borders, frames, tile patterns, labels, text, characters, watermarks, lettering, numbers, decorative effects, sparkles, stray leaves or extras. This is a sheet of isolated individually illustrated items only.
```

## 成菜图集提示词

```text
Use case: stylized-concept
Asset type: A precision sprite atlas for an original Chinese culinary adventure role-playing game. High definition.
Landscape aspect 3:2 (2304x1536), SIX separated beautifully plated individual Chinese dishes as collectible icons in precisely 3 columns and 2 rows on a mathematical grid of six invisible equal-sized squares. Icon centers at x=16.7%,50%,83.3% and y=25%,75%.
Row 1, left to right: an elegant Qinghua blue and white bowl of Chengdu dan dan noodles, glistening thin golden strands in crimson chili oil with mince, crushed peanuts and green scallions | a whole cooked river fish garnished with fresh green Sichuan peppercorn clusters, green onions and scarlet chili rings in a golden broth on an oval white porcelain platter | a fan of slices of sweet Chinese lotus root, every hole stuffed with glutinous rice, gleaming with amber syrup on a small celadon plate.
Row 2, left to right: several glossy dark braised shiitake mushrooms simmered in tea, star cuts visible on mushroom caps, garnished with narrow green tea leaves in a shallow cream ceramic bowl | three delicious pleated open-topped steamed shumai with delicate yellow wrappers each topped by a pink shrimp in a round bamboo dim sum steamer | a hollow carved bright orange full of golden crab meat topped with tiny yellow osmanthus blossoms, its orange peel cap with leaf tilted ajar, served on a celadon saucer.
Style: Gorgeous hand-inked vintage Japanese gourmet adventure anime on cels. Vibrant delicious jewel colors. Exquisite deliberate dark warm contour lines of varying thickness, crisp cel-shaded two-tone shadows on the items, painterly nuances, glossy specular highlights, legible graphic silhouettes, premium finished game illustration. Consistent three-quarter view from slightly above, soft golden light from the upper left. No characters.
Layout is crucial for slicing. Center each icon in its own invisible square cell and scale it to 74% of that cell with clear blank margins around each item. Absolutely nothing crossing any cell edge. Every item fully visible, all cells equally weighted. Flat solid off-white ivory background (#FFFAF0) edge to edge, completely clean, no texture, no gradient, no cast shadows. NO visible grid or borders, frames, tile patterns, labels, text, characters, watermarks, lettering, numbers, decorative effects, sparkles, stray leaves or extras. This is a sheet of isolated individually illustrated items only.
```

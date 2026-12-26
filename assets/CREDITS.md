# 《一闪》美术与声音来源

## 胴丸具足

[Armadura Samurai Do-maru, BMVB](https://sketchfab.com/3d-models/armadura-samurai-do-maru-bmvb-b35366f45556412d98b70276e03853af) 由 [Giravolt](https://sketchfab.com/giravolt) 发布，Aleix Barberà 制作，实物藏于 [Biblioteca Museu Víctor Balaguer](https://www.victorbalaguer.cat/)。原始模型采用 [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) 授权。转换使用 [Objaverse 公开数据集](https://huggingface.co/datasets/allenai/objaverse) 收录的同一份 Sketchfab GLB，文件标识为 `b35366f45556412d98b70276e03853af`。

原始扫描含 1,055,313 个三角面。《一闪》从扫描中移除了展台和枪杆，分离胸背甲、肩甲、护腕、裙甲及头盔面甲。调整比例、对称部件与局部形状后，分别制作精细网格和轻量网格，重新绑定至游戏内角色骨骼，在实时着色器中调整染色、光泽和表面细节。派生网格存于 `assets/domaruMesh.bin`。`assets/domaru.jpg` 和 `assets/domaruNormal.jpg` 是从 GLB 原样提取的颜色贴图和法线贴图。角色服装、武器、身体、动作及玩法由本项目另行制作。原作者与收藏机构未参与游戏开发。

## 渲染与转换

渲染器随单文件游戏内嵌 [Three.js r160](../vendor/three.LICENSE.txt)。模型转换脚本使用 [meshoptimizer](https://github.com/zeux/meshoptimizer) 0.22.0 处理网格，运行游戏和构建 HTML 都不需要安装它。

## 音频

游戏音频通过 Sound 技能生成。`assets/music.mp3` 是原创打击乐配乐，`assets/wind.mp3` 是风声环境音，`assets/fx.mp3` 和 `assets/hit.mp3` 供游戏按战斗事件切片、变速、定位及混响。可在设置中关掉配乐，M 键可切换全部声音。

## 生成图像

以下为内置 imagegen 工具生成的图像及其原始提示词。运行时使用的是转换为 WebP 的本地副本。它们用于引擎的天空、环境、材质及标题。预览截图来自实际游戏渲染。

### [夕照山景](sunset.webp)

保存于 `assets/sunset.webp`。

```text
Use case: stylized-concept. Asset type: original ultra-photorealistic cinematic distant environment plate for a high-end 3D samurai sword duel game, very wide panoramic 2.35:1 landscape, edge-to-edge image without letterbox bars. A breathtaking landscape photograph of rural feudal Japan at the end of a storm in late autumn. Viewed horizontally from the edge of a windswept high pass at human eye level. Across a mist-filled valley stand several layered jagged forested mountain ridges receding into bright golden haze. Dramatic slate blue, pale warm grey and charcoal cumulus above, with an intensely luminous break of pearly gold sunlight in the MIDDLE of the scene near the horizon; the pale golden sun is partly diffused by thin clouds just above a distant snow-streaked mountain peak in the center, delicate light shafts through clouds, atmospheric aerial perspective, textured subtle glowing ivory sky, epic monumental scale, subdued realistic cinematic color. On the ridge near the RIGHT edge at 85 percent of width, a single elegant tall traditional Japanese five-storey dark timber pagoda clearly silhouetted against the bright sky, distant cluster of temple rooftops among pines and red autumn maples. Billowing bands of soft white mist wind horizontally between the dark hills. Near the TOP LEFT, gnarled slim black maple branches with clusters of vivid scarlet Japanese maple leaves reach in from off-screen mostly along just the upper left margin, framing the sky. Keep the central half of the scene open, bright, misty. Landscape sky occupies upper 55 percent, mountains and fog fill lower area, very bottom is dark out-of-focus hillside treetops. Strong and natural tonal contrast and deep colors. Photographic lens, very realistic textures, fine organic detail, epic but restrained, very high resolution. NO people, no warriors, no grass foreground, no ground plane or plaza, no paths or leading lines, no architecture in foreground, no text, no watermark, no UI, no flat illustration.
```

### [背向山景](range.webp)

保存于 `assets/range.webp`。

```text
Use case: photorealistic-natural. Asset type: ultra-wide photographic background panorama for a realistic historical Japanese 3D sword duel on a high mountain pass. Very wide rectangular 3:1 panoramic telephoto landscape photograph, edge to edge uninterrupted. The view facing away from the sunset across the darkening mountains. Upper half is a stormy sky, great sculpted clouds of dark steel-blue and smoky grey breaking to reveal soft pale champagne light near the horizon on BOTH edges. Bottom half is layer upon layer of forested mountain ranges covered with Japanese cedar and small clumps of brilliant deep scarlet Japanese maples at the height of autumn. Atmospheric depth, intricate fine detail. Ragged mountain slopes at the center reach a little above the horizon, low pale fog fills valleys, streaks of white drifting mist at treetop height. Gently lit by the last warm light of sunset from behind the camera, dramatic high dynamic range, lifelike filmic colors. Color palette muted teal, charcoal blue, delicate warm smoke, amber light, vermilion foliage scattered across the ridges. A distant rocky crag rises from the fog in the middle. Camera is level looking horizontally at the landscape in the distance across a deep valley. No visible sun, NO foreground objects, no nearby ground or vegetation, no vehicles or people, no buildings, no letters, no borders. Photorealistic and organic, cinematic high-budget landscape photography.
```

### [湿地地表](earth.webp)

保存于 `assets/earth.webp`。

```text
Use case: photorealistic-natural. Asset type: a perfectly seamless repeating square ground albedo texture tile for a high fidelity videogame. Make a perfectly orthographic top-down photograph straight downward of a 2 by 2 meter patch of bare dark slightly wet packed earthen soil on a mountain path in autumn Japan. This is a micro-detailed damp mottled clay and gravel ground material with irregular shale embedded gravel, many tiny flattened granular pebbles of dark grey schist, a few jagged slightly larger slate rocks embedded flush with the ground, sparse pale brown dry grass blades lying flat and scattered handfuls of individual tiny fallen Japanese maple leaves in deep crimson scarlet and burnt orange. The majority is empty, slightly uneven charcoal brown bare dirt with some patches of smooth dark mud, irregular distributions. Realistic intricate organic detail, varied scale, natural rich detail everywhere, physically based material scan albedo texture, even flat shadowless overcast lighting, neutral color temperature, uniform distribution to all four edges. No cast shadows, no glossy reflections, no lighting gradients, no puddles, no horizon, no plants growing upwards, no repeated grids or symmetry, no large objects, no borders or text. Everything in focus.
```

### [芒草](reeds.webp)

保存于 `assets/reeds.webp`。

```text
Use case: photorealistic-natural. Asset type: a single detailed photorealistic botanical game asset on real transparent alpha background, wide 3:2. A loose, gracefully windswept small clump of real Japanese susuki pampas grass, viewed exactly horizontally from the side. Delicate silver-white long fluffy feathery seed heads on thin golden straw stems rising above narrow pale dry sage leaves. The whole grass clump, from base to highest tip, is visible and isolated; no ground, no ground shadow, no clipping. 16 distinct feathery cream-white ears in a natural distribution at different heights in the upper half, airy with plenty of clear space between them, each gently curved and streaming toward the LEFT in the wind. Wispy long fine dark olive and russet dry blades grow thick and tall in the lower half and arch to the left. Warm autumn backlit seed heads, bright hair-fine translucent filaments, photographic sharp detail. Thin relatively flat arrangement, wide clump growing from a somewhat broad even horizontal line of roots, ready to plant in meadow, no vase, no ribbon, no soil, NO typography, no border or backdrop.
```

### [枫树枝叶](maple.webp)

保存于 `assets/maple.webp`。

```text
Use case: photorealistic-natural. Asset type: game foliage texture, a single full isolated Japanese maple branch on a completely transparent alpha background. Photorealistic natural landscape photography. Wide horizontal 3:2. One intricate, old black-brown rough-barked Japanese maple branch extends diagonally from the bottom LEFT to the upper right and also the lower right. Many gnarled fine black twigs branch into sprays of many hundreds of scarlet and crimson Japanese maple leaves in their full autumn beauty. Various clumps dense and airy, backlit. Thin delicate five to seven lobed leaves, many tiny red shapes grouped, clear holes and gaps between clusters, extremely natural. The characteristic elegant irregular broad windswept lateral spread of a Japanese maple canopy. Color ranges from dark crimson burgundy leaves inside to translucent bright red and a few vermilion ones on the edges. All outer leaves and tips inside frame, use full canvas, horizontal tree branch. No trunk or tree base, no environment, no background, no shadow, no other items, no border, no text.
```

### [材质图集](surfaces.webp)

保存于 `assets/surfaces.webp`。

```text
Use case: photorealistic-natural. Asset type: SQUARE tileable texture atlas for realistic Japanese historical game, high resolution 2x2 perfect grid, exactly FOUR equally sized SQUARE seamless material scans, flush edge-to-edge joined with no borders, no spacing, no labels and no writing. Perfectly orthographic macro photography, flat diffuse albedo, very sharp detail. TOP LEFT quadrant: close-up of worn handwoven dark navy indigo Japanese sashiko-dyed hemp fabric with very subtle woven tonal cloud and wave pattern and diagonal fine drape creases, weathered and slightly dusty, no edges or hems. TOP RIGHT quadrant: old rough dark charcoal blue-black oxidised forged iron surface with very many small pits, beaten metal tiny silver scratches, slightly worn original black lacquer, continuous metal slab no edges or rivets. BOTTOM LEFT quadrant: rich fine-grained chocolate brown splintered bark of an ancient maple trunk, deep textured vertical irregular fissures, tiny pale grey lichens. BOTTOM RIGHT quadrant: mottled weathered rough Japanese grey granite stone with sparse tiny patches of muted olive moss. Full texture material samples, flatly lit in natural daylight with visible material detail. No objects, no highlights, no margins; each square fills exactly a quarter of the picture.
```

### [书法标题](title.webp)

保存于 `assets/title.webp`。

```text
Use case: logo-brand. Asset type: transparent PNG asset for the main title of an original prestige Chinese samurai action game. Exactly the TWO Chinese handwritten calligraphy characters "一闪" in simplified Chinese, side by side on ONE horizontal line, left character 一 and right character 闪. Broad, striking, sweeping, bold, expressive hand-painted grass script in PURE WHITE INK on fully TRANSPARENT alpha background. Strong intense motion of a sharp diagonal sword slash through the horizontal first stroke, gestural, very tactile dry-brush streaks in the brush strokes, sharp tapered ends, a few controlled ink spatters. Forceful thick brush weight, natural bristle texture, sophisticated elegant artist's hand and authentic readable characters; the first single horizontal stroke slightly ascending, the 闪 strong and tall with the 人 distinctly inside the 门. Compact 2:1 wide composition, occupy whole image with small margins so no crop at any edge. Clean alpha only, isolated. No paper, no outlines, no black colour, no square or seal, no decorative elements, no Latin text, no words or marks other than these two characters.
```

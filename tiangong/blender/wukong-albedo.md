# 大圣面部底色

原始贴图保存在 [wukong-albedo.png](wukong-albedo.png)，尺寸为 1254 × 1254 像素。使用内置 image_gen 生成，未使用外部图像 API 或 CLI。

[simian.py](simian.py) 按眼角、眉骨、鼻尖与唇线排布 UV。眼眶留空，成品中由两颗独立的三维眼球替代原图中的眼睛。上、下眼睑单独建模，使用相邻的皮肤纹理。颧部和鼻梁的部分起伏采自减面的原雕塑，耳廓沿用原雕塑局部，详见[署名](../public/credits.html)。

[figures.py](figures.py) 将原始图像编码为 JPEG 并打包到模型里。网页不下载本目录中的 PNG。贴图的五官位置与网格配套，替换图片时应重新对齐特征点。

## 生成提示词

```text
Create ONE square, perfectly centered, symmetrical, STRAIGHT-ON ORTHOGRAPHIC facial albedo projection source for an original realistic 3D Chinese mythological Monkey King hero from the public-domain Journey to the West. It is an isolated photorealistic face texture reference for a character artist, front view, perfectly vertical, 0 degrees rotation, mouth closed. Full face fills almost all the square: forehead at top, chin near bottom. No body, no shoulders, no jewelry, no headgear, no costume, no staff, no hair ornaments, no graphics, no text, no UV lines, no watermark. The sideburn fur must extend right up to the left and right edges and brow fur to the top edge. No colored background.
Art direction: An extraordinarily handsome, regal, youthful adult male celestial simian hero, intelligent and self-possessed, sharp defined cheekbones, strong tapered jaw, expressive dark almond-shaped eyes with a confident slightly upward outer corner and vivid gold-amber irises. A focused, proud, almost mischievous gaze, a hint of a smile in the corners of his closed mouth. Natural dark reddish-brown sweeping sword eyebrows made of individual hairs framing those eyes; clean graphic taper, quiet intensity without a scowl, no anger wrinkles. Warm red umber shading around the eyes blends naturally into sun-kissed honey peach bronze bare skin on a smooth heart-shaped face, warm terracotta tint in the outer eye corners. Subtle real skin pores and tiny peach fuzz, distinct copper to champagne-gold silk fine individual golden monkey hairs following the facial structures, growing away in swept layers from the cheekbones and in a V under the chin, darker roots, crisp fiber detail. Compact slightly upturned small macaque nose with two definite dark nostril slits and a short fine philtrum split over an elegant muzzle and naturally muted warm rose lips. No human beard, no moustache. A beautiful fusion of the noble Chinese classical opera Monkey King and a wild living golden monkey, heroic adult proportions, not a human actor. Neither an ape nor a chubby baby, not cartoon, not a mask. No white or painted makeup, no markings. No scars. 
Technical: extremely detailed clean even diffuse neutral daylight from a large dome, flat shadowless PBR base color, no directional shadows, no rim light, no metallic shine, pin sharp edge to edge like polarized macro capture, no depth of field, no illustration. Both eyes on same level around 39% image height, distance between pupils about 38% of image width; nose tip around 61% height. Keep everything fully frontal. Render the single natural face only.
```

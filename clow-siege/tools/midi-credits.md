# 离线 MIDI 试听曲目

仅用于个人离线试听。原曲、编曲与记谱权利归各自权利人。未核实公开发行或商业授权。

数据来自本机 arrangements/midi.csv 和对应的 B 系列 MIDI。曲名沿用资料库标注，未署名表示未查到记谱人。

|编号|曲名|MIDI 记谱署名|原站条目|来源页|时长|备注|
|---|---|---|---|---|---|---|
|B04|Catch You Catch Me|未署名|Catch You Catch Me|[Little Miss Kinomoto](https://lmk.suppi.net/midis.php)|3:37|站点标为全长版。|
|B01|幸せの桜並木|たかむー|A Happy Row of Cherry Trees|[Little Miss Kinomoto](https://lmk.suppi.net/midis.php)|2:20||
|B14|出逢い|烈|Nostalgia|[Little Miss Kinomoto](https://lmk.suppi.net/midis.php)|1:45|来源题作 Nostalgia，轨道写作「出逢い」。|
|B22|夜の歌|SIKA|Yoru no Uta|[Little Miss Kinomoto](https://lmk.suppi.net/midis.php)|4:11||
|B26|カードの攻撃|Norchion|Attack of a Card|[Animezen](https://animezen.net/midis/card-captor-sakura)|1:09||
|B27|Capture Cards|未署名|Capture Cards|[Animezen](https://animezen.net/midis/card-captor-sakura)|1:57|另一同音符文件题作 Suki to iu kimochi。曲名有歧义。|
|B28|カードを継ぐ者|未署名|Card wo Igumono|[Animezen](https://animezen.net/midis/card-captor-sakura)|2:18||
|B30|追跡|S.T|Chase|[Animezen](https://animezen.net/midis/card-captor-sakura)|1:32||
|B32|楽しいひととき|S.T|Full of energy|[Animezen](https://animezen.net/midis/card-captor-sakura)|1:10|站点题作 Full of energy，内部曲名为「楽しいひととき」。|
|B41|Release|未署名|Release|[Animezen](https://animezen.net/midis/card-captor-sakura)|1:29|来源题名 Release，具体曲目未核准。|
|B42|Sakura Battle Theme|未署名|Sakura Battle Theme|[Animezen](https://animezen.net/midis/card-captor-sakura)|1:37|战斗主题，未确认具体曲号。|
|B43|封印解除|べるがも|Sakura Gambaru|[Animezen](https://animezen.net/midis/card-captor-sakura)|1:38|原站题名与文件内标注不同，按内题「封印解除」记录。|
|B48|さくらのテーマ（II）|Kennek's|Sakura No Theme|[Sala de Música](https://www.geocities.ws/sephy1010/musica.htm)|1:40||
|B16|プラチナ|kou1|Purachina|[Little Miss Kinomoto](https://lmk.suppi.net/midis.php)|4:04||

运行 `python tools/midi.py` 可从默认桌面目录重建曲谱，Python 标准库即可。传入曲号可检查各声部和移调无关的音程片段重合情况，例如 `python tools/midi.py B22 B46`。

播放器沿用 MIDI 的节拍、变速和力度，以毫秒记录起奏位置。略过开头的设备初始化静音，踏板长音按乐器自然衰减收尾。音色由浏览器实时合成，不含录音或外部音色库。专用音源的系统设置、连续弯音与控制器变化没有完整仿真。

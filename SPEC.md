# Formosa Ice 夜市冰壺：第一版實作規格（定稿）

## 0. 執行規則（全程遵守）
- 照 M1 → M4 順序做。每個里程碑結束立刻 `git add -A && git commit`。
- 不要提問。沒寫到的地方選最簡單的做法。不加規格外功能、不重構、不反覆微調美術。
- 只用預設 agent，不開 subagent 或 custom agent，不用瀏覽器代理試玩。驗證只跑 `node tests/selftest.js` 和截圖指令。
- 先讀 `vendor/makefun-game.ts`，照它的介面寫 `main.ts`（Node 22）。vendor 一個字都不改；`main.ts` 必須由你親手改寫，不能留 starter 原版。
- `.makefun/owner.json` 寫入參賽錢包 `4RzuGXDPt4yioftYGQGGeoYwQaEjES5wyY9pnnVMtMFa`；README 加比賽連結 https://make.fun/bounty/best-curling-game-20261228-2125 與標題；LICENSE MIT。
- 提交標題：`Formosa Ice: Night-Market Curling vs a Crafty AI Skip (Sweep, Curl, Takeout)`
- `game/index.html` 雙擊（file://）就能玩。只用傳統 `<script defer src>`，禁止 `type="module"`、`import`、`fetch`、外部圖片/字型/套件、任何網路請求。美術全部 Canvas 繪製，音效全部 WebAudio 合成。字型用系統堆疊。原創，不模仿任何商業遊戲。
- config / physics / rules / ai 不得碰 DOM（Node 測試要直接載入，用 `vm` 串接）。
- 每個 JS 檔第一行是英文用途註解，接著是命名清楚的頂層 const/function，不包 IIFE（程式碼大綱要好看）。
- 遊戲文字以英文為主，中文只作招牌與印章點綴。禁止全螢幕開始黑幕，一打開就是完整亮起的冰道，PLAY 按鈕放角落小面板。

## 1. 檔案
- game/index.html, game/style.css
- game/js/config.js：尺寸、配色、調校常數
- game/js/physics.js：固定步長滑行、旋轉彎曲、刷冰、碰撞
- game/js/rules.js：計分、後手、出界、守衛區、延長局
- game/js/ai.js：模擬搜尋、叫球、Skip Call 推薦
- game/js/render-rink.js：冰面、圓壘、夜市攤位、燈籠、天燈
- game/js/render-stones.js：冰壺、刷痕、撞擊特效、朱印彈字
- game/js/render-hud.js：逐局比分表、後手、剩餘壺、冰況
- game/js/fortune.js：擲筊、冰況籤
- game/js/input.js, game/js/audio.js, game/js/scenes.js, game/js/main.js
- tests/selftest.js, tools/capture.js

## 2. 版面（邏輯畫布 1280×800，等比縮放；冰道橫向，左投右壘，壓縮比例不照真實）
- y 0–120：HUD，深夜空背景。左：FORMOSA ICE / 夜市冰壺。中：逐局比分表（1 2 3 4 TOT，兩隊各一列，每格帶小 🔨 標示該局 hammer）。右：END n/4、HAMMER（鐵鎚圖示＋隊色）、雙方剩餘壺圖示。
- y 120–170：條紋棚頂攤位與招牌（剉冰、珍奶、雞排），掛紅燈籠串，燈籠暖光暈溢到冰道邊緣（加法混合低透明度）。
- 冰面：x 40–1240、y 170–660。投壺點 (110,415)；hog line x=430；圓心 (1000,415)；back line x=1190。
- 圓壘半徑 190 / 127 / 63 / 16，外圈邊緣壓極淡海棠花窗弧紋，圓心金色銅錢徽章。冰壺半徑 25。
- y 680–800：IN / OUT 旋轉鈕、DRAW / GUARD / TAKEOUT 叫球鈕、力道條（標 GUARD / DRAW / TAKEOUT 三區刻度）、SWEEP ENERGY 條、一行操作提示、木質邊框。
- 字級：比分數字 ≥64px，END / HAMMER ≥30px，任何文字 ≥20px（縮圖要看得懂）。

## 3. 配色（外暗內亮，嚴禁撞色）
- 夜色背景 #171F45；冰面 #E6F5F9（淺色平塗，不加雜訊顆粒，防截圖爆檔案大小）
- 圓壘由外到內：#1F7A8C、#FFFFFF、#86CBA6、#FFFFFF，圓心金 #D9A441
- 冰壺：深灰花崗岩外圈 #454B5C＋霧面撞擊環＋隊色蓋＋會隨自轉轉動的金屬把手＋高光＋落地柔影。紅隊 #E03131（龜甲紋、金把手），金隊 #F2B705（銅錢紋、銀把手）。兩隊都加白色外描邊。
- 燈籠 #E8402A / #FFC857；刷痕藍色 #2563C9 短鋸齒筆觸（alpha 0.7）＋星點（淺冰上禁用白色光暈）
- 朱印彈字：紅色方框印章風英文短詞 TAKEOUT! / DOUBLE! / STEAL! / GUARD! / BUTTON!

## 4. 物理（唯一一份，玩家、AI、預測線共用）
- 固定步長 dt=1/240 s，累加器推進，每幀最多補 8 步防切分頁瞬移。
- 摩擦減速 a=180 px/s²（冰況籤微調，見 §8）。
- 旋轉：每步把速度向量旋轉 spin * 36 * dt / max(speed,60) 弧度，spin=±1；彎曲不得增加總動能（先偏方向再正規化乘回減速後速度）。
- 刷冰中：a × 0.88、彎曲量 × 0.5。SWEEP ENERGY 按住消耗、放開回充，滑鼠左右快揮給脈衝加成。
- 力道以「停止距離」定義：v0 = sqrt(2*a*d)。power 0 停在 x=330，60 停在 x=1000，100 停在 x=1800，分段線性。
- 碰撞：等質量、恢復係數 0.9、重疊沿法線推開分離（防黏壺震盪）；被撞的壺 spin=0；觸發衝擊波環＋冰屑＋碰撞音。
- 安全閥：speed < 2.2 px/s 歸零停轉；單壺滑行最長 12 s 強制靜止。
- `simulateShot(stones, shot)` 純函式（先複製 stones），回傳停止後盤面與軌跡。預測線用同一套物理畫虛線彎曲路徑＋終點鬼影壺＋第一次接觸的反彈短箭頭，不畫假直線。

## 5. 規則
- 4 局；每局每隊 `STONES_PER_TEAM = 5`，交替投，後手隊投最後一顆。開賽擲筊決定 hammer（§8）。
- 出界移除：停在 hog line 前、碰到邊線、整顆越過 back line。
- 圓壘內：圓心距離 ≤ 190+25。計分：最近圓心的隊伍，每顆比對方最近壺更近的壘內壺得 1 分。
- 後手：沒得分的隊拿 hammer；空局（0-0）hammer 不換。
- 守衛區 FGZ（簡化，寫死）：每局第 1–2 投停止後，停在 hog line 與圓壘之間（壘外）的壺標記 isProtectedGuard；第 3–4 投出手前快照盤面，若任一敵方受保護壺被擊出界，立即還原快照、移除違規投出的壺、彈朱印 `FGZ! RESTORED`。第 5 投起解除。HUD 顯示 FGZ: ON/OFF。
- 4 局平手打延長局直到分出勝負。狀態機明確：AIMING → SLIDING → SETTLING → NEXT_TURN → END_SCORING → NEXT_END → MATCH_COMPLETE；壺未停不得進下一回合，計分動畫中不得投壺。

## 6. 操作
- 滑鼠位置 = 瞄準目標：方向與力道由游標決定。滾輪或 W/S 加減力道，方向鍵左右微調。
- Q/E 或按鈕選旋轉。點擊或 Enter 投出。投出後按住滑鼠或 Space = 刷冰；滑鼠左右快揮也刷。
- pointermove/pointerup 綁 window 防拖出畫布卡死。
- 瞄準時畫虛線預測彎曲路徑（不含刷冰）、目標圈、力道條三區。
- Skip Call：每輪玩家出手前，AI 評估函式給最佳建議，冰道畫淡金脈動靶圈＋徽章 `CALL: DRAW/GUARD/TAKEOUT`，不強制服從。投完給評價標籤（PERFECT DRAW / CLEAN TAKEOUT / CLOSE CALL 等，不額外給分）。
- 第一壺顯示三步教學。R 重開、M 靜音、F 加速 AI 回合。

## 7. AI（阿公 Skip）
- 候選球：角度 × 力道 × 旋轉格點 18–24 組，加上針對每顆對方壺的 takeout；全部用 `simulateShot` 評估（headless、<5ms，不做 MCTS）。分批 setTimeout，畫面不可卡。
- 評分：局末分差為主；加分：自家壘內壺、保護得分壺的守衛；扣分：對方持有 shot stone；FGZ 違規候選權重 -999。有 hammer 且投最後一壺時，空局優於只得 1 分。
- 取前 6 名，各加雜訊重模擬 5 次，選期望值最高者。難度雜訊（角度/力道）：Easy 1.2°/5，Normal 0.6°/2.5，Hard 0.25°/1。第 3–4 局 Normal 落後 ≥2 分時誤差收斂 15%。
- 投前 0.85 秒顯示對話泡泡叫球（例 "Draw to the button!"）、瞄準弧線與目標圈；滑行偏短時自己刷冰（竹刷動畫＋刷痕）。

## 8. 特色
- 開賽擲筊決定 hammer：聖筊（一正一反）玩家拿、陰筊 AI 拿、笑筊重擲。
- 每得 1 分升起一盞隊色天燈，停在 HUD 夜空，整場累積（Lantern Rush）。
- takeout 成功：鞭炮紙屑爆開＋朱印大字 TAKEOUT!。
- 計分時從圓心畫量測線到每顆得分壺並編號，跳出 +N；即時優勢標記 HOLDING +N。
- 最後一局 HUD 顯示 FINAL END，最後一壺顯示 LAST STONE。
- (M4) 每局抽冰況籤，HUD 紅紙條顯示：FAST 快冰（a×0.9）、STICKY 黏冰（a×1.1）、SWINGY 大彎（彎曲×1.3）。AI 與預測線用同一參數。
- (M4) 開場選 Easy / Normal / Hard 三位攤主。
- 音效 WebAudio 合成：滑行噪聲（隨速度）、石壺碰撞、竹刷掃冰、五聲音階鑼／木魚得分、FGZ 木魚雙敲。第一次互動後解鎖 AudioContext。

## 9. 截圖模式
`index.html?shot=cover|aim|takeout|final`：載入 scenes.js 固定盤面，用正式 renderer 畫靜止畫格（不播音、不跑 AI）。只能呈現遊戲中真的會出現的畫面。壺不得重疊，比分表、hammer、天燈數量必須符合規則。四張各自證明不同能力，不要長得像複製貼上，也不要空冰道。
1. 1-cover.jpg：END 4/4，紅 3（2,0,1）金 2（0,2,0），hammer 金。壘內 5 顆、守衛 2 顆、1 顆紅壺滑行中拖長刷痕。泡泡 "SWEEP! 掃！"。完整 HUD＋天燈。
2. 2-aim.jpg：虛線彎過守衛到目標圈、鬼影壺、力道條在 TAKEOUT 區、IN 鈕亮起、Skip Call 靶圈、AI 壺在壘內。
3. 3-takeout.jpg：撞擊瞬間，兩顆壺拖殘影分開、衝擊波環、鞭炮紙屑、≥80px 朱印 TAKEOUT!、SWEEP ENERGY 條。
4. 4-final.jpg：量測線與編號、"RED WINS 5–2"、完整逐局比分表、7 盞天燈、PLAY AGAIN。面板放左半部空冰面，不遮圓壘。
`tools/capture.js`：用本機 Chrome/Chromium headless 截 1280×800 到 screenshots/，輸出 JPEG quality 0.85，單檔 >256 KiB 依序降 0.78/0.72/0.65 重壓；檢查每張尺寸與下緣無空白條。嚴禁為截圖下載安裝新瀏覽器套件；本機無工具就輸出一行手動截圖說明並停止。

## 10. 驗收（tests/selftest.js，只跑一次最小檢查）
- power 60、spin 0 停在圓心 ±20px；power 60、spin ±1 側偏 60–130px 且方向相反。
- 計分案例：得 2 分、壘外不計、空局 hammer 不換、FGZ 違規還原。
- Easy AI 對戰 20 場全部結束，無 NaN、停止後無重疊壺。
- game/ 內找不到 `http://`、`https://`、`import `、`type="module"`、`fetch(`。
- 印出 vendor/makefun-game.ts 的 SHA-256 供核對未改動；執行一次 main.ts 確認無錯誤。
- screenshots/*.jpg 每張 ≤262144 bytes。

## 里程碑
- M1：config、physics、冰面/冰壺/HUD 繪製（直接做到完稿品質）、輸入，可以投壺。
- M2：rules、AI、擲筊、天燈、量測線、完整 4 局、selftest 通過。
- M3：scenes、capture、4 張截圖、main.ts、README。此時必須可提交。
- M4：冰況籤、難度選擇、音效潤飾；重跑 selftest 和截圖。截圖只看一輪、最多修一次就停。

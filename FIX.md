# v1.1 精準修正清單
只做下面列的事。不重構、不加新功能、不開 subagent、不改 vendor/makefun-game.ts。先讀 scenes.js、rules.js、render-hud.js，再按需要讀其他檔。

## A. 盤面必須符合規則（最優先）
1. rules.js：後手邏輯必須是「該局沒得分的隊拿 hammer，空局不換；先手偷分時原 hammer 方續留」。selftest 加案例：先手偷分後 hammer 仍在原持有隊；後手得分後 hammer 換手。
2. scenes.js 只寫盤面、前幾局得分、第 1 局 hammer、本局已投顆數。HAMMER、剩餘壺、LIES、量測線、總分一律用正式遊戲的同一段程式算，不可寫死。
3. selftest 逐一檢查 4 個場景：hammer 符合歷史；先手已投顆數等於後手或多 1；場上每隊顆數不超過已投顆數；壺不重疊；4-final 第 4 局得分等於 scoreEnd(盤面)。
4. 目前錯誤，修完逐項確認：
   - 2-aim：紅隊第 1 局偷 2 分，第 2 局 hammer 應為 GOLD（現在 RED）。
   - 3-takeout：金隊第 2 局得分，第 3 局 hammer 應為 RED（現在 GOLD）。
   - 1-cover：場上紅金各 4 顆，剩餘壺圖示卻顯示各只投 3 顆。
   - 4-final：量測線標 1、2、3（紅得 3 分），比分卻寫 2。正確是 RED WINS 6–2，天燈 8 盞。右上角改顯示 MATCH END，不掛 hammer；勝出卡加紅色「勝」印章。

## B. 畫面硬傷
5. 天燈現在蓋在標題上像破圖。移到「夜市冰壺」下方一排（x 28–320、y 86–116），畫成有光暈和燈穗的燈籠。標題上不得有任何圖形。
6. 夜市招牌被燈籠串壓住：調整攤位列高度與繪製順序，燈籠不壓文字；冰道頂部加極淡暖橘光暈（lighter 低透明度）和微弱斜向反光，維持亮冰高對比。
7. 3-takeout 要一眼看出撞擊：紅壺撞上金壺瞬間，金壺往 back line 飛，兩壺後各 3 個漸淡殘影＋粗速度線；撞擊點鞭炮放射半徑 ≥90px、紙屑 ≥10px。移除粉紅色圓。TAKEOUT! 大字移到左半部空冰面，不蓋圓壘。
8. 1-cover 刷痕要明顯：滑行紅壺移到 x≈700，寬 ≥40px 深藍刷痕＋冰屑從 x≈300 拖到壺後；掃帚畫成斜向竹柄＋扇形刷毛，長 ≥70px。其他壺讓開這條路線。
9. 2-aim：虛線寬 5px、明顯彎曲，終點真的撞到金壺，畫接觸圈＋金壺飛出方向箭頭。用 simulateShot 驗證。
10. hammer 圖示改金色實心小木槌 #F2C14E（現在灰斜線像刮痕）；剩餘壺空心圓框提亮。任何泡泡和標籤不得蓋住冰壺。

## C. 讓賣點看得見
11. 比分表兩列改 "RED · YOU" 和 "GOLD · 阿公 AI"。2-aim 加阿公對話泡泡（不蓋壺）。
12. 移除 "FGZ: OFF"，原位置改紅紙條顯示本局冰況（例 "ICE: FAST 快冰"）。"HOLDING +2 GOLD" 改 "GOLD LIES 2"。
13. 加分（前面都完成才做）：冰面左上畫淡色 "FORMOSA ICE 夜市" 冰上標誌填空白；瞄準畫面加 POWER 百分比。

## 驗收
- `node tests/selftest.js` 通過。
- `node tools/capture.js` 重拍，4 張都 ≤262144 bytes。
- 打開 4 張截圖對照本清單，最多再修一輪就停。
- `node main.ts` 正常後 `git add -A; git commit -m "v1.1: fix scene consistency and visuals"`，立即停止並回報。

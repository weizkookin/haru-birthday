井SUN陽 HAPPY HARU DAY｜正式上線起始套件

目前狀態：這是已整理好的可部署起始專案，尚未公開上線。因為需要由網站擁有者建立 Cloudflare、GitHub、Supabase 帳號並授權，不能替你代辦帳號註冊或取得金鑰。

建議免費架構：
- Cloudflare Pages：提供免費 pages.dev 網址與靜態網站託管。
- Supabase：登入、資料庫、私有照片儲存。
官方 Cloudflare Pages 文件： https://developers.cloudflare.com/pages/get-started/git-integration/

部署步驟：
1. 建立 Supabase 專案：https://supabase.com
2. Supabase SQL Editor 執行 supabase/schema.sql。
3. 在 public/app.js 填入 Supabase Project URL、anon/publishable key、賣貨便網址。
4. 建立 GitHub repository，把 public 資料夾內容及其餘專案檔案上傳。
5. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git，選取 repository；Build command 留空，Build output directory 填 public。完成後取得免費 *.pages.dev 網址。
6. Supabase Authentication → URL Configuration，將 Cloudflare Pages 網址設為 Site URL，並加入 Redirect URL。
7. 管理員審核後端必須完成後才能正式收件：建立 Supabase Edge Function，驗證管理員 JWT / app_metadata role，再由伺服器端更新 orders.status。service_role key 只能放在 Edge Function Secrets，絕不可放在 app.js。
8. 將 app.js 的管理員審核畫面接上 Edge Function，並測試一般會員無法核准訂單。
9. 正式開放前測試：兩個不同帳號、留言私密性、照片私有存取、訂單核准後才集章、抽獎資格。

重要：目前此套件包含前台、資料表及基本 RLS；管理員 Edge Function、公開模糊留言牆 API、主視覺圖與賣貨便網址仍待主辦方設定。因此不能將它當作已完成安全審核的正式收件網站直接宣傳。

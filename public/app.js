import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
// 請填入 Supabase Project URL、anon/publishable key、賣貨便網址與主辦方 Email
const URL='https://prxaycanvxxgvadplrae.supabase.co', KEY='sb_publishable_Dz5yQLpi_1GXBz3ky-CZnw_7KkKoPcU', SHOP='YOUR_SELLER_URL';
const ADMIN_EMAIL='YOUR_ADMIN_EMAIL';
const ready=!URL.startsWith('YOUR_')&&!KEY.startsWith('YOUR_');
const sb=ready?createClient(URL,KEY):null;let user=null,profile=null;
const $=id=>document.getElementById(id);if(SHOP.startsWith('http'))$('shop').href=SHOP;
function say(id,t){$(id).innerHTML='<div class="status">'+String(t).replace(/[<>]/g,'')+'</div>'}
function page(p){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id===p));document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x.dataset.p===p));scrollTo(0,0)}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>page(b.dataset.p));
function render(){let f=[!!profile?.message_done,!!profile?.goods_done,!!profile?.photo_done],n=f.filter(Boolean).length;$('count').textContent=user?`${n} / 3 COMPLETED`:'登入後顯示 0 / 3';f.forEach((v,i)=>{$('s'+i).classList.toggle('done',v);$('s'+i).querySelector('.seal').textContent=v?'✓':'0'+(i+1)});$('bar').style.width=n/3*100+'%';$('lockcount').textContent=n+' / 3';$('locked').hidden=n===3;$('lotform').hidden=n!==3}
async function refresh(){if(!sb||!user){render();return}let {data}=await sb.from('profiles').select('*').eq('id',user.id).maybeSingle();profile=data;render()}
async function upload(file){let ext=file.name.split('.').pop().replace(/[^a-z0-9]/gi,'');let path=user.id+'/'+crypto.randomUUID()+'.'+ext;let {error}=await sb.storage.from('birthday-private').upload(path,file,{contentType:file.type});if(error)throw error;return path}

$('login').onclick = async () => {
  if (!sb) {
    return say('authMsg', 'Google 登入尚未設定完成。');
  }

  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: location.origin
    }
  });

  if (error) {
    say('authMsg', 'Google 登入失敗：' + error.message);
  }
};

$('sendmsg').onclick=async()=>{if(!sb||!user)return alert('請先登入。');let body=$('msg').value.trim(),file=$('msgfile').files[0];if(!body&&!file)return alert('請輸入留言或上傳手寫圖片。');try{let image_path=file?await upload(file):null;let {error}=await sb.from('messages').insert({user_id:user.id,nickname:$('nickname').value.trim()||'匿名',body,image_path});if(error)throw error;say('msgstate','留言已提交，第一枚印章已取得。');await refresh()}catch(e){say('msgstate','提交失敗：'+e.message)}};
$('sendorder').onclick=async()=>{if(!sb||!user)return alert('請先登入。');let order_number=$('order').value.trim(),buyer_identity=$('buyer').value.trim();if(!order_number||!buyer_identity)return alert('請填寫訂單編號及識別資訊。');let {error}=await sb.from('orders').insert({user_id:user.id,order_number,buyer_identity});say('orderstate',error?.message||'訂單已送交主辦方審核，通過前不會取得印章。')};
$('photo').onchange=()=>{let f=$('photo').files[0];if(f){$('photoPreview').src=URL.createObjectURL(f);$('photoPreview').hidden=false}};
$('sendphoto').onclick=async()=>{if(!sb||!user)return alert('請先登入。');let f=$('photo').files[0];if(!f)return alert('請先選擇照片。');try{let image_path=await upload(f);let {error}=await sb.from('photo_submissions').insert({user_id:user.id,image_path,note:$('memo').value.trim()});if(error)throw error;say('photostate','照片已提交，第三枚印章已取得。');await refresh()}catch(e){say('photostate','上傳失敗：'+e.message)}};
$('apply').onclick=async()=>{if(!profile?.message_done||!profile?.goods_done||!profile?.photo_done)return alert('尚未集滿三枚印章。');let {error}=await sb.from('lottery_entries').insert({user_id:user.id,nickname:$('lotname').value.trim(),contact:$('contact').value.trim()});say('lotstate',error?.message||'抽獎申請已送出。')};
async function init(){if(!sb){render();return}let {data:{session}}=await sb.auth.getSession();user=session?.user||null;sb.auth.onAuthStateChange((_e,s)=>{user=s?.user||null;setTimeout(refresh,0)});await refresh()}init();

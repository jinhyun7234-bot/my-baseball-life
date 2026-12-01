// Supabase Edge Function: naver-userinfo
// 네이버 사용자 정보({resultcode, response:{id,email,...}})를 Supabase가 읽는 표준 모양({sub, email, name})으로 바꿔 주는 중계
// 비밀 키 없음 · 받은 네이버 토큰을 그대로 네이버에 넘겨서 결과만 펼쳐 줌
Deno.serve(async (req) => {
  const auth = req.headers.get('Authorization') || '';
  const r = await fetch('https://openapi.naver.com/v1/nid/me', { headers: { Authorization: auth } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.resultcode !== '00' || !j.response) {
    return new Response(JSON.stringify({ error: 'naver_userinfo_failed' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  }
  const u = j.response;
  return new Response(JSON.stringify({
    sub: u.id, id: u.id, email: u.email || '', email_verified: !!u.email,
    name: u.name || u.nickname || '', nickname: u.nickname || '', picture: u.profile_image || ''
  }), { headers: { 'Content-Type': 'application/json' } });
});

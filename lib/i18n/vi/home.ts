/**
 * Vietnamese copy — the Living Home: the altar card, the feed, the giỗ
 * rails, the remembrance calendar.
 *
 * This is the part of the app that already thought in Vietnamese — giỗ,
 * hương, âm lịch — so here the translation mostly removes the English
 * scaffolding around words the family was using all along.
 */
export const home: Record<string, string> = {
  // ── greeting and presence ─────────────────────────────────────────────────
  'Chào buổi': 'Chào buổi',
  'Quiet so far — no one else has been by today.':
    'Hôm nay còn yên ắng — chưa ai khác ghé qua.',
  '{name} has been by today.': '{name} đã ghé qua hôm nay.',
  '{first} and {second} have been by today.': '{first} và {second} đã ghé qua hôm nay.',
  '{names} & 1 other have been by today.': '{names} và 1 người nữa đã ghé qua hôm nay.',
  '{names} & {n} others have been by today.': '{names} và {n} người nữa đã ghé qua hôm nay.',

  // ── the altar ─────────────────────────────────────────────────────────────
  Remembrance: 'Tưởng nhớ',
  '· Remembrance': '· Tưởng nhớ',
  'Remembrance approaching': 'Sắp đến ngày giỗ',
  'Ngày giỗ · today': 'Ngày giỗ · hôm nay',
  'Giỗ · {name} · {nth} remembrance': 'Giỗ · {name} · lần {nth}',
  'in remembrance': 'tưởng nhớ',
  'Hôm nay là ngày giỗ của ': 'Hôm nay là ngày giỗ của ',
  'On ': 'Ngày ',
  ', your family lights incense in remembrance.': ', gia đình thắp hương tưởng nhớ.',
  'The {nth} remembrance of {name}. Wherever you are, light a nén hương and sit with them for a moment.':
    'Giỗ lần {nth} của {name}. Dù bạn ở đâu, hãy thắp một nén hương và ngồi lại với người một lát.',
  'The {nth} remembrance of {name} is near. If you have a memory of them, this is a good week to put it down.':
    'Sắp đến giỗ lần {nth} của {name}. Nếu bạn còn giữ một kỷ niệm về người, tuần này là lúc nên ghi lại.',
  '· Lit incense today': '· Đã thắp hương hôm nay',
  'be the first to light one': 'hãy là người thắp nén hương đầu tiên',
  "· From today's giỗ": '· Từ ngày giỗ hôm nay',
  'From the giỗ': 'Từ ngày giỗ',
  '· In remembrance': '· Cùng tưởng nhớ',
  'nobody has said yet': 'chưa ai lên tiếng',
  'Đã thắp hương': 'Đã thắp hương',
  'Thắp một nén hương': 'Thắp một nén hương',
  'Add a memory': 'Thêm một kỷ niệm',
  'Visit their page': 'Xem trang của người',
  'What to bring →': 'Mang gì đến →',
  '· you · open': '· bạn · còn trống',
  'No giỗ is near —': 'Chưa đến ngày giỗ nào —',
  'an ordinary week': 'một tuần bình thường',
  'Remembrances appear here on their own, counted from the death dates in your record. Until one is near, the good week to write something down is any week.':
    'Ngày giỗ tự hiện ra ở đây, tính từ ngày mất trong gia phả. Khi chưa đến ngày nào, thì tuần nào cũng là tuần tốt để ghi lại một điều gì đó.',
  'Share a memory': 'Chia sẻ một kỷ niệm',
  'Open the remembrance calendar': 'Mở lịch giỗ',

  // ── the giỗ rail ──────────────────────────────────────────────────────────
  'Giỗ · ahead': 'Giỗ · sắp tới',
  'full →': 'xem đủ →',
  'No remembrance in the next four months. A giỗ appears here once a death date is in the record —':
    'Bốn tháng tới không có ngày giỗ nào. Một ngày giỗ sẽ hiện ra khi gia phả có ngày mất —',
  'add one': 'thêm một ngày',
  'never synced': 'chưa đồng bộ lần nào',
  'last synced today': 'đồng bộ lần cuối hôm nay',
  'last synced yesterday': 'đồng bộ lần cuối hôm qua',
  'last synced {n} days ago': 'đồng bộ lần cuối {n} ngày trước',
  'sign in again': 'đăng nhập lại',

  // ── on this day ───────────────────────────────────────────────────────────
  '· On this day': '· Ngày này năm xưa',
  'Reading the record…': 'Đang đọc gia phả…',
  'Nothing in the record for {date} — not yet.': 'Gia phả chưa ghi gì cho ngày {date}.',
  '· Add a date you know': '· Thêm một ngày bạn nhớ',
  '{caption}, hôm nay năm {year}.': '{caption}, hôm nay năm {year}.',
  '· 1 year ago': '· 1 năm trước',
  '· {n} years ago': '· {n} năm trước',

  // ── the feed ──────────────────────────────────────────────────────────────
  'The feed': 'Dòng kỷ niệm',
  'The feed · all your families': 'Dòng kỷ niệm · tất cả các gia đình',
  'The week, and the weeks before.': 'Tuần này, và những tuần đã qua.',
  'Gathering the week…': 'Đang gom lại tuần này…',
  'The week so far': 'Tuần này đến giờ',
  'The week so far · all your families': 'Tuần này đến giờ · tất cả các gia đình',
  '· Giỗ approaching': '· Sắp đến ngày giỗ',
  'Read the rest of the week →': 'Đọc tiếp cả tuần →',
  'The feed is resting — it could not be reached. Try again in a moment.':
    'Dòng kỷ niệm đang nghỉ — không kết nối được. Thử lại sau một lát.',
  '{family} could not be reached — its memories are missing here':
    'Không kết nối được {family} — kỷ niệm của gia đình này đang thiếu ở đây',
  '· about': '· về',
  YOU: 'BẠN',
  React: 'Bày tỏ',
  '· react': '· bày tỏ',
  'Reply to {name}': 'Trả lời {name}',
  'Reply to {name}…': 'Trả lời {name}…',
  'Someone in the family': 'Một người trong nhà',

  // ── composing a memory ────────────────────────────────────────────────────
  'What do you remember?': 'Bạn nhớ điều gì?',
  'What do you remember, {name}?': '{name} nhớ điều gì?',
  'A title, if it wants one': 'Một cái tên, nếu cần',
  'The memory, in your words…': 'Kỷ niệm, bằng lời của bạn…',
  'Write a little something first.': 'Hãy viết một chút gì đó đã.',
  '+ Add a photo': '+ Thêm ảnh',
  'Photo to attach': 'Ảnh đính kèm',
  'Remove photo': 'Bỏ ảnh',
  'Sending the photo…': 'Đang gửi ảnh…',
  'Photo upload failed': 'Không tải được ảnh lên',
  'Keep this memory': 'Giữ lại kỷ niệm này',
  'Keeping…': 'Đang lưu…',
  'Keep this in': 'Giữ trong',
  'Kept in ·': 'Được giữ trong ·',
  'No family to keep this in — sign in first': 'Chưa có gia đình để lưu — hãy đăng nhập trước',
  'Who is this about?': 'Kỷ niệm này về ai?',
  'Search the family…': 'Tìm trong gia đình…',
  'Remove {name}': 'Bỏ {name}',
  "A small thing is enough. Tag who it's about, and it's kept on their page.":
    'Một điều nhỏ cũng đủ. Gắn tên người trong kỷ niệm, nó sẽ được giữ trên trang của họ.',
  "Untagged memories stay in the feed but don't reach anyone's page.":
    'Kỷ niệm không gắn tên vẫn nằm trong dòng kỷ niệm, nhưng không đến trang của ai cả.',

  // ── a person's wall ───────────────────────────────────────────────────────
  Memories: 'Kỷ niệm',
  'What the family remembers of {name}.': 'Những gì gia đình còn nhớ về {name}.',
  'Gathering memories…': 'Đang gom kỷ niệm…',
  'Nothing here yet. Be the first to remember {name} — a photo, a story, a small thing.':
    'Chưa có gì ở đây. Hãy là người đầu tiên nhớ về {name} — một tấm ảnh, một câu chuyện, một điều nhỏ.',
  'Share a memory of {name}…': 'Chia sẻ một kỷ niệm về {name}…',
  'Giỗ của {name} is in 1 day — share a memory of them':
    'Còn 1 ngày nữa là giỗ {name} — chia sẻ một kỷ niệm về người',
  'Giỗ của {name} is in {n} days — share a memory of them':
    'Còn {n} ngày nữa là giỗ {name} — chia sẻ một kỷ niệm về người',

  // ── claim prompt ──────────────────────────────────────────────────────────
  "doesn't know who you are on the family tree yet.":
    'chưa biết bạn là ai trong gia phả.',

  // ── lịch giỗ ──────────────────────────────────────────────────────────────
  'Lịch giỗ': 'Lịch giỗ',
  'The year of remembrance.': 'Một năm tưởng nhớ.',
  'Print this list': 'In danh sách này',
  'Every giỗ in the twelve months ahead': 'Tất cả ngày giỗ trong mười hai tháng tới',
  ', across all of your families': ', của tất cả các gia đình',
  '— lunar dates, kept on solar paper.': '— ngày âm lịch, ghi trên tờ lịch dương.',
  'No dated remembrances in the record yet — death dates in the gia phả appear here.':
    'Gia phả chưa có ngày giỗ nào — ngày mất được ghi trong gia phả sẽ hiện ra ở đây.',
  '{family} could not be reached — its giỗ are missing from this list.':
    'Không kết nối được {family} — ngày giỗ của gia đình này đang thiếu trong danh sách.',
  'Sign in again': 'Đăng nhập lại',

  // ── the rail's "Your families" card ───────────────────────────────────────
  '· Your families': '· Các gia đình của bạn',
  '1 new': '1 mới',
  '{n} new': '{n} mới',
  'last memory {when}': 'kỷ niệm mới nhất {when}',
  'nothing written yet': 'chưa ai ghi lại điều gì',
  "can't be reached": 'không kết nối được',

  // ── the home page's own footer ────────────────────────────────────────────
  'VietFam · Held in remembrance · MMXXVI · Your record, exportable always':
    'VietFam · Giữ trong tưởng nhớ · MMXXVI · Dữ liệu của bạn, xuất ra được bất cứ lúc nào',
  'Privacy · Open data · TV · EN': 'Riêng tư · Dữ liệu mở · TV · EN',
  '1 reply': '1 trả lời',
  '{n} replies': '{n} trả lời',
}

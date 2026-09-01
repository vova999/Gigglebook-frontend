/**
 * Chi — branch audiences inside a house: the composer's audience picker, a
 * chi's own page, founding one, and the keeper's levers.
 *
 * "Chi" itself stays as it is in both languages: it is the family's own
 * word for a branch of the họ, and the English UI borrows it rather than
 * translating it into something a Vietnamese family would not say.
 */

export const chi: Record<string, string> = {
  // ── composer ───────────────────────────────────────────────────────────────
  'Post to': 'Đăng cho',
  '{family} — everyone': '{family} — cả nhà',
  'Everyone in the family': 'Cả nhà',
  '{n} people': '{n} người',
  "{names} won't see this — not in {chi}.": '{names} sẽ không thấy bài này — không thuộc {chi}.',

  // ── the chi and its feed ───────────────────────────────────────────────────
  Chi: 'Chi',
  'Descendants of {name}': 'Con cháu {name}',
  '{n} seats': '{n} chỗ',
  '1 memory': '1 kỷ niệm',
  '{n} memories': '{n} kỷ niệm',
  'Opening the chi…': 'Đang mở chi…',
  'No such chi here': 'Không có chi này',
  "This chi may have been deleted, or the link is not one of {family}'s.":
    'Chi này có thể đã bị xóa, hoặc đường dẫn không thuộc {family}.',
  '← Back to {family}': '← Về {family}',
  'Share a memory with {chi}…': 'Kể một kỷ niệm với {chi}…',
  "Gathering this chi's memories…": 'Đang gom kỷ niệm của chi…',
  '{chi} could not be reached. Its memories will return when it can.':
    'Không kết nối được {chi}. Kỷ niệm sẽ trở lại khi kết nối được.',
  "Nothing here yet — this is where {chi}'s memories will gather.":
    'Chưa có gì — kỷ niệm của {chi} sẽ tụ về đây.',
  'Only the chi reads what is written here.': 'Chỉ người trong chi đọc được những gì viết ở đây.',
  "You're not in {chi}.": 'Bạn không ở trong {chi}.',
  'A chi is entered from the tree: claim your place in {family} and, if it stands under {anchor}, the door opens. A keeper of the chi can also let you in.':
    'Vào chi là qua gia phả: nhận vị trí của bạn trong {family}, nếu vị trí ấy thuộc dòng {anchor} thì cửa mở. Người giữ chi cũng có thể mời bạn vào.',
  'Claim your place': 'Nhận vị trí của bạn',
  'Giỗ · in this chi': 'Giỗ · trong chi',
  'No remembrance in this chi for the next four months.':
    'Bốn tháng tới chi không có ngày giỗ nào.',

  // ── who is in it ───────────────────────────────────────────────────────────
  'Who is in this chi': 'Ai trong chi này',
  'let in by a keeper': 'người giữ đã mời vào',
  'kept out by a keeper': 'người giữ đã giữ ngoài',
  'not under this ancestor': 'không thuộc dòng này',
  'Keep out': 'Giữ ngoài',
  'Let in': 'Mời vào',
  Undo: 'Hoàn lại',
  'In the house, not in the chi': 'Trong nhà, không trong chi',
  'Reading the roster…': 'Đang đọc danh sách…',
  'Nobody with an account yet — the seats are on the tree, waiting to be claimed.':
    'Chưa ai có tài khoản — các chỗ đang ở trên gia phả, chờ được nhận.',
  '{n} seats not yet claimed: {names}': '{n} chỗ chưa ai nhận: {names}',
  'and {n} more': 'và {n} người nữa',

  // ── the keeper's drawer ────────────────────────────────────────────────────
  'Chi keeper tools': 'Công cụ người giữ chi',
  Name: 'Tên',
  'Cover photo': 'Ảnh bìa',
  'Follow the tree': 'Theo gia phả',
  'Re-read who stands under {name} now — a birth, a marriage, a correction. What you let in or kept out by hand stays.':
    'Đọc lại xem ai đang thuộc dòng {name} — một em bé mới sinh, một đám cưới, một chỗ sửa trên gia phả. Người bạn đã tự tay mời vào hay giữ ngoài vẫn giữ nguyên.',
  'Reading the tree…': 'Đang đọc gia phả…',
  'Re-read the tree': 'Đọc lại gia phả',
  '{added} newly seated, {gone} no longer under {name}':
    'Thêm {added} chỗ, {gone} người không còn thuộc dòng {name}',
  'Nothing changed — the chi already matches the tree.':
    'Không có gì thay đổi — chi đã khớp với gia phả.',
  Delete: 'Xóa',
  "Take the memories down first — a chi with {n} memories in it can't be deleted.":
    'Hãy gỡ kỷ niệm trước — chi còn {n} kỷ niệm thì chưa xóa được.',
  'Delete this chi': 'Xóa chi này',
  'Sure? Delete {chi}': 'Chắc chứ? Xóa {chi}',
  'The chi is founded.': 'Đã lập chi.',
  'Could not found the chi': 'Chưa lập được chi',
  'Could not change the chi': 'Chưa sửa được chi',
  'Could not re-read the tree': 'Chưa đọc lại được gia phả',
  'Could not change who is in the chi': 'Chưa đổi được người trong chi',
  'The chi is gone.': 'Đã xóa chi.',
  'Could not delete the chi': 'Chưa xóa được chi',
  'No family session': 'Chưa đăng nhập gia đình nào',

  // ── the tree ───────────────────────────────────────────────────────────────
  'This person has no ID in the tree': 'Người này chưa có mã trong gia phả',
  'Could not read the tree': 'Chưa đọc được gia phả',
  'The tree did not answer for this ancestor': 'Gia phả không trả lời về tổ tiên này',

  // ── the family page ────────────────────────────────────────────────────────
  'Branches of this house': 'Các chi trong nhà',
  'you are in': 'bạn ở trong',
  'No chi yet. A chi is one branch of the family — everyone under one ancestor — and what is written for it stays inside it.':
    'Chưa có chi nào. Một chi là một nhánh của gia đình — con cháu của một tổ tiên — và những gì viết cho chi ở lại trong chi.',
  '+ Found a chi': '+ Lập chi',
  'Claim your place in the tree to found a chi.': 'Nhận vị trí của bạn trên gia phả để lập chi.',

  // ── founding ───────────────────────────────────────────────────────────────
  'Found a chi': 'Lập chi',
  'One branch of {family}: everyone under one ancestor, and what is written for them stays with them.':
    'Một nhánh của {family}: con cháu của một tổ tiên, và những gì viết cho họ ở lại với họ.',
  'Anchored to': 'Tính từ',
  'your parent': 'cha mẹ bạn',
  'your grandparent': 'ông bà bạn',
  'your great-grandparent': 'cụ của bạn',
  'your ancestor': 'tổ tiên của bạn',
  'Or another ancestor': 'Hoặc một tổ tiên khác',
  change: 'đổi',
  '{n} people under {name}': '{n} người thuộc dòng {name}',
  '{k} of them have accounts': '{k} người đã có tài khoản',
  'Its name': 'Tên chi',
  "You're not under {name} — a chi is founded from inside it.":
    'Bạn không thuộc dòng {name} — chi được lập từ bên trong.',
  'Founding…': 'Đang lập…',
  'Found this chi': 'Lập chi này',
}

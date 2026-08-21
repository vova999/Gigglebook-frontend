/** Vietnamese copy — the app bar, the menu, family switching, invites. */
export const nav: Record<string, string> = {
  // ── the bar itself ────────────────────────────────────────────────────────
  Home: 'Trang chính',
  Search: 'Tìm kiếm',
  Map: 'Bản đồ',
  People: 'Mọi người',
  'Family Tree': 'Gia phả',
  Photos: 'Ảnh',
  Chat: 'Trò chuyện',
  Settings: 'Cài đặt',
  Menu: 'Menu',
  'Toggle menu': 'Mở/đóng menu',
  Notifications: 'Thông báo',
  Primary: 'Chính',
  'Sign out': 'Đăng xuất',

  // ── which family am I looking at ──────────────────────────────────────────
  '· all your families': '· tất cả các gia đình của bạn',
  '{section} of': '{section} của',
  of: 'của',
  'Active family: {name}. Switch family': 'Gia đình đang xem: {name}. Đổi gia đình',
  'Showing {name}. Choose another family': 'Đang xem {name}. Chọn gia đình khác',
  'Show this page for': 'Xem trang này của',
  "{name}'s page": 'Trang của {name}',
  "Open {name}'s page": 'Mở trang của {name}',
  'Family page': 'Trang gia đình',
  'Add a family…': 'Thêm một gia đình…',
  'This family': 'Gia đình này',

  // ── section names, for the scope bar ──────────────────────────────────────
  Places: 'Địa điểm',
  Events: 'Sự kiện',
  Families: 'Gia đình',
  Sources: 'Nguồn',
  Citations: 'Trích dẫn',
  Repositories: 'Kho lưu trữ',
  Notes: 'Ghi chú',
  Blog: 'Nhật ký',
  Charts: 'Biểu đồ',
  Tasks: 'Công việc',
  Export: 'Xuất dữ liệu',

  // ── invites ───────────────────────────────────────────────────────────────
  'Invite family': 'Mời người nhà',
  'Who is this invite for?': 'Lời mời này dành cho ai?',
  'Optional — pick who this invite is for, and joining links them to their record. Leave empty for a general link.':
    'Không bắt buộc — chọn người nhận lời mời, khi tham gia họ sẽ được gắn thẳng vào hồ sơ của mình. Để trống nếu muốn một liên kết chung.',
  'Accepting will recognize them as {name} in the tree.':
    'Khi nhận lời mời, họ sẽ được ghi nhận là {name} trong gia phả.',
  'How should this family appear to them?': 'Gia đình này hiện ra với họ dưới tên gì?',
  'Our family': 'Gia đình mình',
  'They join as': 'Họ tham gia với vai trò',
  'Member — can view': 'Thành viên — chỉ xem',
  'Editor — can add & edit': 'Biên tập — thêm và sửa',
  'Owner — can manage the family': 'Chủ nhà — quản lý cả gia đình',
  'Create invite link': 'Tạo liên kết mời',
  'Copy link': 'Sao chép liên kết',
  'Invite link copied': 'Đã sao chép liên kết mời',
  'Could not create the invite': 'Không tạo được lời mời',
  'Anyone with this link can join until you revoke it. Treat it like a group invite.':
    'Ai có liên kết này cũng vào được cho tới khi bạn thu hồi. Hãy coi nó như một lời mời chung.',
  'Anyone with this link can join until it expires — or until you revoke it below.':
    'Ai có liên kết này cũng vào được cho tới khi nó hết hạn — hoặc bạn thu hồi ngay bên dưới.',
  'The link lasts': 'Liên kết có hiệu lực',
  '7 days': '7 ngày',
  '30 days': '30 ngày',
  'Until revoked': 'Đến khi thu hồi',
  "Links you've shared": 'Liên kết bạn đã chia sẻ',
  'for {name}': 'dành cho {name}',
  '{count} joined': '{count} người đã vào',
  'lasts until {date}': 'còn hiệu lực đến {date}',
  'no expiry': 'không hết hạn',
  Revoke: 'Thu hồi',
  'Invite revoked — the link no longer works': 'Đã thu hồi — liên kết không còn dùng được',
  'Could not revoke the invite': 'Không thu hồi được lời mời',
  'Share one link. They sign in with their own VietFam account — this family appears beside any others they belong to.':
    'Chỉ cần chia sẻ một liên kết. Họ đăng nhập bằng tài khoản VietFam của mình — gia đình này sẽ nằm cạnh những gia đình khác của họ.',
  'Only a family owner can create invites. Ask the keeper of this tree.':
    'Chỉ chủ nhà mới tạo được lời mời. Hãy hỏi người giữ gia phả này.',
  "Invites need the social backend — it isn't configured in this build.":
    'Lời mời cần dịch vụ cộng đồng — bản dựng này chưa cấu hình.',

  // ── members ───────────────────────────────────────────────────────────────
  'Who is in this house': 'Ai đang ở trong nhà',
  you: 'bạn',
  Remove: 'Gỡ',
  'Yes, remove {name}': 'Đúng, gỡ {name}',
  '{name} no longer has access to this family': '{name} không còn quyền vào gia đình này',
  'Could not remove them': 'Không gỡ được',
  'Leave this family': 'Rời gia đình này',
  'Sure? You would need a new invite to return':
    'Chắc chứ? Muốn quay lại bạn sẽ cần lời mời mới',
  'You have left this family': 'Bạn đã rời gia đình này',
  'Could not leave': 'Không rời được',

  // ── roles ─────────────────────────────────────────────────────────────────
  member: 'thành viên',
  contributor: 'người đóng góp',
  editor: 'biên tập',
  owner: 'chủ nhà',
  keeper: 'người giữ gia phả',
  'Family tree': 'Gia phả',
}

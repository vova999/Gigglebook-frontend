/**
 * Vietnamese copy — the family tree canvas, its settings, the person panel,
 * the charts, and adding a relative from a card.
 *
 * The kin words themselves live in lib/tree/add-relative.ts, which has had a
 * Vietnamese column since before this dictionary existed.
 */
export const tree: Record<string, string> = {
  // ── the canvas ────────────────────────────────────────────────────────────
  'The family tree': 'Gia phả',
  'Pan · drag · Zoom · scroll': 'Kéo để di chuyển · lăn chuột để phóng to',
  'Search for a person…': 'Tìm một người…',
  'Search for a root person…': 'Tìm người làm gốc…',
  'Root person': 'Người làm gốc',
  'root person': 'người làm gốc',
  '· Begin the tree': '· Bắt đầu gia phả',
  'Choose a': 'Chọn một',
  'to begin.': 'để bắt đầu.',
  'The tree grows outward from whoever you place at its centre. You can change them at any time.':
    'Gia phả toả ra từ người bạn đặt ở trung tâm. Bạn có thể đổi người này bất cứ lúc nào.',
  'Or browse all people →': 'Hoặc xem tất cả mọi người →',
  'Reset to your home person': 'Về lại người trung tâm của bạn',
  'Back to your own place in the tree': 'Về lại chỗ của bạn trong gia phả',
  'Finding your place in the tree…': 'Đang tìm chỗ của bạn trong gia phả…',
  'Are you in this tree? Find yourself →': 'Bạn có trong gia phả này không? Tìm mình →',
  'Claim your place in the tree and it becomes your centre':
    'Nhận chỗ của bạn trong gia phả, và nơi đó thành trung tâm của bạn',
  Me: 'Tôi',
  Living: 'Còn sống',
  Ancestors: 'Tổ tiên',
  Descendants: 'Con cháu',
  Fan: 'Quạt',
  'Direct ancestors of the root person': 'Tổ tiên trực hệ của người làm gốc',
  'Descendants of the root person': 'Con cháu của người làm gốc',
  'Ancestor fan from the root person': 'Quạt tổ tiên tính từ người làm gốc',
  'Relationships around the root person': 'Quan hệ quanh người làm gốc',

  // ── tree controls ─────────────────────────────────────────────────────────
  'Go back': 'Lùi lại',
  'Go forward': 'Tiến tới',
  'Go to home person': 'Về người trung tâm',
  'Tree settings': 'Cài đặt gia phả',
  'View person details': 'Xem chi tiết người này',

  // ── tree settings ─────────────────────────────────────────────────────────
  'Tree Settings': 'Cài đặt gia phả',
  'Configure how the family tree is displayed': 'Chọn cách hiển thị gia phả',
  'Chart Orientation': 'Hướng biểu đồ',
  'Vertical — ancestors above, descendants below': 'Dọc — tổ tiên ở trên, con cháu ở dưới',
  'Horizontal — generations flow left to right': 'Ngang — các đời chạy từ trái sang phải',
  'Name Display Format': 'Cách hiển thị tên',
  'Surname, then given name': 'Họ trước, tên sau',
  'Given name, then surname': 'Tên trước, họ sau',
  'Generations shown': 'Số đời hiển thị',
  'Generations back': 'Số đời về trước',
  'Generations down': 'Số đời về sau',
  'Ancestor generations': 'Số đời tổ tiên',
  'How many generations of ancestors and descendants to show around the focus person. Includes your siblings, cousins, aunts/uncles and their families — but not in-law families.':
    'Hiển thị bao nhiêu đời tổ tiên và con cháu quanh người đang xem. Gồm anh chị em, anh chị em họ, cô dì chú bác và gia đình của họ — không gồm gia đình bên thông gia.',
  'How many generations of direct ancestors the pedigree reaches back — parents, grandparents, and beyond.':
    'Sơ đồ truy về bao nhiêu đời tổ tiên trực hệ — cha mẹ, ông bà, và xa hơn.',
  'How many generations of descendants the pedigree follows down — children, grandchildren, and beyond.':
    'Sơ đồ theo xuống bao nhiêu đời con cháu — con, cháu, và xa hơn.',
  'How many rings of ancestors the fan reaches back — parents, grandparents, and beyond.':
    'Quạt toả ra bao nhiêu vòng tổ tiên — cha mẹ, ông bà, và xa hơn.',
  'Applies to both the Ancestors and Descendants charts.':
    'Áp dụng cho cả biểu đồ Tổ tiên và Con cháu.',
  "Include daughters' children (cháu ngoại)": 'Gồm cả con của con gái (cháu ngoại)',
  "When off, the tree follows sons' lines only — daughters appear, but their children are not shown (the traditional gia phả convention).":
    'Khi tắt, gia phả chỉ theo dòng con trai — con gái vẫn hiện ra, nhưng con của họ thì không (theo lệ gia phả truyền thống).',
  'Save Settings': 'Lưu cài đặt',
  'Reset to Defaults': 'Về mặc định',

  // ── the person panel ──────────────────────────────────────────────────────
  Profile: 'Hồ sơ',
  Facts: 'Thông tin',
  'Immediate Family': 'Gia đình gần',
  'Born {date}': 'Sinh {date}',
  'Died {date}': 'Mất {date}',
  'No dates recorded': 'Chưa ghi ngày nào',
  'No facts recorded yet.': 'Chưa ghi thông tin nào.',
  'No relatives in the record.': 'Gia phả chưa ghi người thân nào.',
  'Person not found.': 'Không tìm thấy người này.',
  'Set as root person': 'Đặt làm người làm gốc',
  'This is the root person': 'Đây là người làm gốc',
  ' · Root': ' · Gốc',

  // ── adding a relative ─────────────────────────────────────────────────────
  'Add to the tree': 'Thêm vào gia phả',
  'Add & open full profile': 'Thêm và mở hồ sơ đầy đủ',
  'Adding…': 'Đang thêm…',
  'A {kin} of {name} — wife, husband, or the person they share a life with.':
    '{kin} của {name} — vợ, chồng, hay người cùng chung một đời.',
  'The {kin} of {name}. A name is enough — record what else is known, or add it later.':
    '{kin} của {name}. Chỉ cần một cái tên — ghi thêm những gì đã biết, hoặc để sau.',
  'Which family?': 'Thuộc gia đình nào?',
  "{name} has more than one family on record, so we can't tell which one this child belongs to.":
    'Gia phả ghi {name} có nhiều hơn một gia đình, nên chưa rõ người con này thuộc gia đình nào.',
  'Please choose which family this child belongs to.':
    'Hãy chọn gia đình mà người con này thuộc về.',
  'Family {n}': 'Gia đình {n}',
  'with {name}': 'với {name}',
  'no partner recorded · ': 'chưa ghi vợ/chồng · ',
  'partner not loaded · ': 'chưa tải được vợ/chồng · ',
  'no children yet': 'chưa có con',

  // ── charts ────────────────────────────────────────────────────────────────
  'Charts & Visualizations': 'Biểu đồ và hình ảnh',
  'Explore your family tree through interactive visual representations':
    'Khám phá gia phả bằng những hình ảnh tương tác',
  'Tree Chart': 'Biểu đồ cây',
  'Tree Chart Preview': 'Xem trước biểu đồ cây',
  'Hierarchical family tree': 'Gia phả theo tầng',
  'Fan Chart': 'Biểu đồ quạt',
  'Fan Chart Preview': 'Xem trước biểu đồ quạt',
  'Circular ancestor view': 'Tổ tiên theo hình quạt tròn',
  Hourglass: 'Đồng hồ cát',
  'Ancestors and descendants': 'Tổ tiên và con cháu',
  Relationship: 'Quan hệ',
  'Connection between two people': 'Mối liên hệ giữa hai người',
  'View Chart': 'Xem biểu đồ',
  'Tip:': 'Mẹo:',
  'Click on any chart type above to view it full-screen. Charts are interactive - hover over nodes to see more information.':
    'Bấm vào một loại biểu đồ ở trên để xem toàn màn hình. Biểu đồ có tương tác — rê chuột lên từng ô để xem thêm.',
  'Tracing the line back…': 'Đang lần theo dòng về trước…',
  'Following the line down…': 'Đang lần theo dòng xuống dưới…',
  'Drawing the generations…': 'Đang vẽ các đời…',
  'Gathering the family…': 'Đang gom cả nhà lại…',
  'No data found for this person': 'Không có dữ liệu cho người này',
  'Failed to load family tree': 'Không tải được gia phả',
  'Failed to load ancestors': 'Không tải được tổ tiên',
  'Failed to load descendants': 'Không tải được con cháu',
  'Failed to load fan chart': 'Không tải được biểu đồ quạt',
  'No {kin} recorded': 'Chưa ghi {kin}',
  'Show this person’s parents / family': 'Hiện cha mẹ / gia đình của người này',
  'Center the tree on this person': 'Đặt người này vào giữa gia phả',
  'GIA PHẢ · HELD IN REMEMBRANCE · MMXXVI': 'GIA PHẢ · GIỮ TRONG TƯỞNG NHỚ · MMXXVI',
}

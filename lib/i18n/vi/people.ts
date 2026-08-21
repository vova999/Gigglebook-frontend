/**
 * Vietnamese copy — people: the directory, a person's page, adding one,
 * editing every part of them, and the filters over the list.
 */
export const people: Record<string, string> = {
  // ── the directory ─────────────────────────────────────────────────────────
  'Add Person': 'Thêm người',
  'Search by name or ID...': 'Tìm theo tên hoặc mã...',
  '1 person in your family tree': '1 người trong gia phả',
  '{n} people in your family tree': '{n} người trong gia phả',
  'No people in your family tree': 'Gia phả chưa có ai',
  'No people found. Add your first person to get started!':
    'Chưa tìm thấy ai. Hãy thêm người đầu tiên để bắt đầu!',
  'Failed to load people. Please check your connection and try again.':
    'Không tải được danh sách người. Kiểm tra kết nối rồi thử lại.',
  '{n} people': '{n} người',
  'Gramps ID': 'Mã Gramps',
  'Given name': 'Tên',
  'Birth Date': 'Ngày sinh',
  'Death Date': 'Ngày mất',
  'Last changed': 'Sửa lần cuối',

  // ── filters ───────────────────────────────────────────────────────────────
  'Narrow down the list of people': 'Thu hẹp danh sách người',
  'Gender:': 'Giới tính:',
  'Any gender': 'Mọi giới tính',
  'Birth year': 'Năm sinh',
  'Death year': 'Năm mất',
  'Birth from': 'Sinh từ',
  'Birth to': 'Sinh đến',
  'Death from': 'Mất từ',
  'Death to': 'Mất đến',
  From: 'Từ',
  To: 'Đến',
  Properties: 'Thuộc tính',
  'Has media': 'Có hình ảnh',
  'Has notes': 'Có ghi chú',
  'Has events': 'Có sự kiện',
  'Has citations': 'Có trích dẫn',
  Associations: 'Liên hệ',
  'Tag filtering will be available when tags are loaded':
    'Lọc theo nhãn sẽ dùng được khi nhãn đã tải xong',

  // ── a person's page ───────────────────────────────────────────────────────
  Overview: 'Tổng quan',
  'Personal Information': 'Thông tin cá nhân',
  'Life Summary': 'Tóm tắt cuộc đời',
  'Life Events': 'Sự kiện trong đời',
  'Family Relationships': 'Quan hệ gia đình',
  'Spouses & Children': 'Vợ/chồng và con cái',
  'Quick Actions': 'Thao tác nhanh',
  References: 'Tham chiếu',
  Nickname: 'Tên thường gọi',
  Gender: 'Giới tính',
  'b. {year}': 's. {year}',
  'Father:': 'Cha:',
  'Mother:': 'Mẹ:',
  'Spouse:': 'Vợ/chồng:',
  'Date unknown': 'Không rõ ngày',
  'No life events recorded': 'Chưa ghi sự kiện nào trong đời',
  'No events recorded': 'Chưa ghi sự kiện nào',
  'No family relationships recorded': 'Chưa ghi quan hệ gia đình nào',
  'No media attached': 'Chưa gắn hình ảnh nào',
  'Media Gallery ({n})': 'Thư viện ảnh ({n})',
  'View in Tree': 'Xem trong gia phả',
  'View Family': 'Xem gia đình',
  'Show on Map': 'Xem trên bản đồ',
  "The person you're looking for doesn't exist.": 'Không có người bạn đang tìm.',

  // ── claiming your own record ──────────────────────────────────────────────
  'This is you': 'Đây là bạn',
  'This is': 'Đây là',
  here: 'ở đây',
  'This is me': 'Đây là tôi',
  'This record is marked deceased — claim anyway?':
    'Hồ sơ này ghi là đã mất — vẫn nhận?',
  'never mind': 'thôi bỏ qua',
  'release claim': 'bỏ nhận',
  '(claiming moves your identity here)': '(nhận hồ sơ sẽ chuyển danh tính của bạn sang đây)',
  "Keeper's lever: release a stale or mistaken claim":
    'Quyền của người giữ gia phả: gỡ một hồ sơ đã nhận nhầm hoặc không còn đúng',

  // ── adding a person ───────────────────────────────────────────────────────
  'Add a person': 'Thêm một người',
  'A name is enough to start — everything else can come now or later.':
    'Chỉ cần một cái tên là bắt đầu được — mọi thứ khác có thể ghi ngay hoặc để sau.',
  'Who are they?': 'Người này là ai?',
  'Name and gender — the rest is optional.': 'Tên và giới tính — phần còn lại không bắt buộc.',
  Surname: 'Họ',
  Nguyễn: 'Nguyễn',
  'Ngọc Tú': 'Ngọc Tú',
  Title: 'Danh xưng',
  'Dr., Ông, Bà…': 'Ông, Bà, Cụ…',
  Suffix: 'Phần đuôi tên',
  'Jr., III…': 'Con, Đệ tam…',
  'Called by': 'Thường gọi là',
  'Bé Tư': 'Bé Tư',
  'If it differs from the given name': 'Nếu khác với tên chính',
  'Names they also go by': 'Những tên khác của người này',
  'The names the family actually uses, and any formal trimmings.':
    'Những tên gia đình vẫn gọi, và các danh xưng trang trọng nếu có.',
  'Add more now — other names, birth, passing, a first note':
    'Ghi thêm ngay — tên khác, ngày sinh, ngày mất, một ghi chú đầu tiên',
  'Hide details (what you typed is kept)': 'Ẩn bớt (những gì bạn đã nhập vẫn được giữ)',
  'Or skip it — all of this can be added later from their profile.':
    'Hoặc bỏ qua — tất cả những điều này có thể thêm sau từ trang của người.',
  'Where were they born?': 'Người này sinh ra ở đâu?',
  Passing: 'Qua đời',
  'They have passed away': 'Người này đã mất',
  'Where did they pass away?': 'Người này mất ở đâu?',
  'First note': 'Ghi chú đầu tiên',
  'She ran the market stall in Hội An for forty years…':
    'Bà bán hàng ở chợ Hội An suốt bốn mươi năm…',
  "Whatever the family knows — work, where they lived, how they're remembered.":
    'Bất cứ điều gì gia đình còn nhớ — nghề nghiệp, nơi ở, người được nhớ đến thế nào.',
  Privacy: 'Riêng tư',
  'Mark this record private': 'Đánh dấu hồ sơ này là riêng tư',
  'Hidden from guest viewers; family members with edit rights still see it.':
    'Khách xem sẽ không thấy; người nhà có quyền sửa vẫn xem được.',
  'Create person': 'Tạo hồ sơ',
  'Create & add another': 'Tạo và thêm người nữa',
  '{name} is in the tree': '{name} đã có trong gia phả',
  'Open profile': 'Mở hồ sơ',
  'Please give them a name.': 'Hãy đặt cho người này một cái tên.',
  'Could not add this person.': 'Không thêm được người này.',
  'Unnamed person': 'Người chưa có tên',
  'living or unknown': 'còn sống hoặc không rõ',
  'child of {parents}': 'con của {parents}',
  'Already in the tree?': 'Đã có trong gia phả?',
  'Similar names found — open one in a new tab to compare before adding a twin.':
    'Có những tên gần giống — mở một hồ sơ ở tab mới để đối chiếu trước khi thêm trùng.',

  // ── editing a person ──────────────────────────────────────────────────────
  'Edit Person': 'Sửa hồ sơ',
  'Each section saves on its own.': 'Mỗi phần được lưu riêng.',
  'Back to profile': 'Về trang hồ sơ',
  'Back to People': 'Về danh sách người',
  'Loading person...': 'Đang tải hồ sơ...',
  'Person not found': 'Không tìm thấy người này',
  'This person does not exist.': 'Người này không tồn tại.',
  'Failed to load person data.': 'Không tải được dữ liệu hồ sơ.',
  'View only': 'Chỉ xem',
  "Your role in this family doesn't include editing records.":
    'Vai trò của bạn trong gia đình này không bao gồm quyền sửa hồ sơ.',

  'Who they are': 'Người này là ai',
  'Names, gender and privacy.': 'Tên, giới tính và quyền riêng tư.',
  'Surname prefix': 'Tiền tố họ',
  'van, de, đặng…': 'văn, thị, đặng…',
  'Save names & privacy': 'Lưu tên và quyền riêng tư',

  'Life events': 'Sự kiện trong đời',
  'Birth and passing — a year is enough.': 'Ngày sinh và ngày mất — chỉ cần năm cũng được.',
  'Save life events': 'Lưu sự kiện trong đời',
  'Life events saved': 'Đã lưu sự kiện trong đời',
  'Could not save the life events.': 'Không lưu được sự kiện trong đời.',
  'Could not load the recorded event — saving is disabled so nothing gets overwritten.':
    'Không đọc được sự kiện đã ghi — tạm khoá việc lưu để không ghi đè lên dữ liệu cũ.',
  "Recorded as “{date}” — a date shape this form can't edit without flattening it. Change it in Gramps desktop; the place below is still editable.":
    'Được ghi là “{date}” — dạng ngày mà biểu mẫu này không sửa được nếu không làm mất chi tiết. Hãy sửa trong Gramps trên máy tính; phần địa điểm bên dưới vẫn sửa được.',

  'Facts & links': 'Thông tin và liên kết',
  'Occupation, cause of death, a website — anything with a name and a value.':
    'Nghề nghiệp, nguyên nhân mất, một trang web — bất cứ gì có tên và giá trị.',
  'Save facts & links': 'Lưu thông tin và liên kết',
  'Could not save.': 'Không lưu được.',

  'Labels shared across the whole tree.': 'Nhãn dùng chung cho cả gia phả.',
  'Could not add the tag.': 'Không thêm được nhãn.',
  'Could not remove the tag.': 'Không bỏ được nhãn.',

  // ── notes on a person ─────────────────────────────────────────────────────
  'Add a note': 'Thêm ghi chú',
  'Recorded as a Person Note on their page.': 'Được ghi thành ghi chú về người trên trang của họ.',
  'No notes yet.': 'Chưa có ghi chú nào.',
  'Empty note': 'Ghi chú trống',
  'Loading note…': 'Đang tải ghi chú…',
  'Could not load this note.': 'Không tải được ghi chú này.',
  'Could not load that note for editing.': 'Không mở được ghi chú này để sửa.',
  'Edit note': 'Sửa ghi chú',
  'Save note': 'Lưu ghi chú',
  'Note saved': 'Đã lưu ghi chú',
  'Could not save the note.': 'Không lưu được ghi chú.',
  'Could not remove the note.': 'Không bỏ được ghi chú.',
  'Remove from this person': 'Bỏ khỏi người này',
  'The note is shared wherever it is attached; this edits it everywhere.':
    'Ghi chú này dùng chung ở mọi nơi nó được gắn vào; sửa ở đây là sửa ở tất cả.',
  'This note carries text styling from Gramps desktop — saving here will keep the words and drop the styling.':
    'Ghi chú này có định dạng chữ từ Gramps trên máy tính — lưu ở đây sẽ giữ lại chữ và bỏ phần định dạng.',

  // ── photos ────────────────────────────────────────────────────────────────
  'Add a photo': 'Thêm ảnh',
  'Change photo': 'Đổi ảnh',
  'Upload photo': 'Tải ảnh lên',
  'Attach existing': 'Gắn ảnh có sẵn',
  Attach: 'Gắn',
  'Set as portrait': 'Đặt làm ảnh đại diện',
  'No photos attached yet.': 'Chưa gắn ảnh nào.',
  'Remove from this person (the photo itself stays in the tree)':
    'Bỏ khỏi người này (ảnh vẫn còn trong gia phả)',
  'The first photo is their portrait — the one shown here, in the family list and on their tree card.':
    'Ảnh đầu tiên là ảnh đại diện — ảnh hiện ở đây, trong danh sách gia đình và trên thẻ gia phả.',
  'The same photo can sit on several records — a wedding picture belongs to both spouses.':
    'Một tấm ảnh có thể thuộc nhiều hồ sơ — ảnh cưới thuộc về cả hai vợ chồng.',
  'Could not upload the photo.': 'Không tải được ảnh lên.',
  'Could not attach the photo.': 'Không gắn được ảnh.',
  'Could not set the portrait.': 'Không đặt được ảnh đại diện.',
  'Could not remove the photo.': 'Không bỏ được ảnh.',

  // ── the danger zone ───────────────────────────────────────────────────────
  'Danger zone': 'Vùng nguy hiểm',
  'Delete this person': 'Xoá người này',
  'Deleting…': 'Đang xoá…',
  'Removes this person from the tree. Their events stay behind as unlinked records.':
    'Xoá người này khỏi gia phả. Các sự kiện của họ vẫn còn lại dưới dạng bản ghi rời.',
  'Are you sure you want to delete this person? This action cannot be undone.':
    'Bạn chắc chắn muốn xoá người này? Thao tác này không hoàn tác được.',

  // ── the person selector ───────────────────────────────────────────────────
  'Select Person': 'Chọn người',
  'Search people...': 'Tìm người...',
  'Loading people...': 'Đang tải danh sách người...',
  'No people found.': 'Không tìm thấy ai.',
}

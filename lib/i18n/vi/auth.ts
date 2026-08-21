/** Vietnamese copy — signing in, joining a family, founding one, resets. */
export const auth: Record<string, string> = {
  // ── sign in ───────────────────────────────────────────────────────────────
  'Welcome back': 'Mừng bạn trở lại',
  'Welcome back, {name}': 'Mừng bạn trở lại, {name}',
  'Welcome to VietFam': 'Chào mừng đến VietFam',
  'Welcome to {family}': 'Chào mừng bạn đến với {family}',
  Chào: 'Chào',
  'One account for all your families — sign in with your email.':
    'Một tài khoản cho mọi gia đình của bạn — đăng nhập bằng email.',
  'Your families follow your account — on any device.':
    'Các gia đình đi theo tài khoản của bạn — trên bất kỳ thiết bị nào.',
  Password: 'Mật khẩu',
  Username: 'Tên đăng nhập',
  'Sign in': 'Đăng nhập',
  'Signing in…': 'Đang đăng nhập…',
  'Login failed': 'Đăng nhập không thành công',
  'Login successful!': 'Đăng nhập thành công!',
  'Sign-in failed': 'Đăng nhập không thành công',
  "Forgot your password? Ask your family's keeper for a reset link.":
    'Quên mật khẩu? Hãy nhờ người giữ gia phả gửi cho bạn liên kết đặt lại.',
  'Design mode — direct Gramps sign-in (no account service configured).':
    'Chế độ thiết kế — đăng nhập thẳng vào Gramps (chưa cấu hình dịch vụ tài khoản).',

  // ── register ──────────────────────────────────────────────────────────────
  'Create an account': 'Tạo tài khoản',
  'Create Account': 'Tạo tài khoản',
  'Create account': 'Tạo tài khoản',
  'Create your account': 'Tạo tài khoản của bạn',
  'Creating account...': 'Đang tạo tài khoản...',
  'Enter your details to get started with VietFam':
    'Điền thông tin của bạn để bắt đầu với VietFam',
  'Full Name': 'Họ và tên',
  'Confirm Password': 'Nhập lại mật khẩu',
  'Already have an account?': 'Đã có tài khoản?',
  'I have an account': 'Tôi đã có tài khoản',
  "I'm new": 'Tôi là người mới',
  'Registration failed': 'Đăng ký không thành công',
  'Registration successful! Please sign in.': 'Đăng ký thành công! Mời bạn đăng nhập.',
  'John Doe': 'Nguyễn Văn A',
  'john@example.com': 'ban@vidu.com',
  'Username must be at least 3 characters': 'Tên đăng nhập cần ít nhất 3 ký tự',
  'Invalid email address': 'Địa chỉ email không hợp lệ',
  'Full name is required': 'Vui lòng nhập họ và tên',
  'Password must be at least 8 characters': 'Mật khẩu cần ít nhất 8 ký tự',
  "Passwords don't match": 'Hai mật khẩu không khớp nhau',

  // ── invites ───────────────────────────────────────────────────────────────
  'Reading the invitation…': 'Đang mở lời mời…',
  'That does not look like an invite link': 'Đây không giống một liên kết mời',
  'This invite has closed': 'Lời mời này đã đóng',
  'Have an invite link?': 'Bạn có liên kết mời?',
  'Have an invite link? Open it — it signs you up and in, in one step.':
    'Bạn có liên kết mời? Hãy mở nó — vừa đăng ký vừa đăng nhập chỉ trong một bước.',
  'Paste it here…': 'Dán liên kết vào đây…',
  Open: 'Mở',
  '{family} invites you': '{family} mời bạn',
  '{family} knows you as {person}': '{family} biết bạn là {person}',
  "Joining recognizes you as {person} in the family tree — your page, your place. You'll join as {role}.":
    'Khi tham gia, bạn được ghi nhận là {person} trong gia phả — trang riêng, chỗ đứng riêng. Bạn tham gia với vai trò {role}.',
  "You'll join as {role} — this family will appear beside any others in your VietFam account.":
    'Bạn tham gia với vai trò {role} — gia đình này sẽ nằm cạnh những gia đình khác trong tài khoản VietFam của bạn.',
  'Join {family}': 'Tham gia {family}',
  'Joining…': 'Đang tham gia…',
  'Could not join': 'Không tham gia được',
  'Sign in & join': 'Đăng nhập và tham gia',
  'Create account & join': 'Tạo tài khoản và tham gia',
  'Signed in as': 'Đang đăng nhập với',
  'Your name': 'Tên của bạn',
  'How the family knows you': 'Cách gia đình gọi bạn',
  'How your family knows you': 'Cách gia đình gọi bạn',
  'One moment…': 'Chờ một chút…',

  // ── the account page ──────────────────────────────────────────────────────
  'Finding your families…': 'Đang tìm các gia đình của bạn…',
  'No families yet — open an invite link, or found your own below.':
    'Chưa có gia đình nào — hãy mở một liên kết mời, hoặc lập gia phả của riêng bạn ở dưới.',
  'Go to your home →': 'Về trang chính của bạn →',
  'Could not open this family': 'Không mở được gia đình này',
  "Couldn't open {families} — its posts may be missing from Home":
    'Không mở được {families} — bài viết của gia đình này có thể thiếu ở Trang chính',
  "Couldn't open {families} — try again from your families list":
    'Không mở được {families} — hãy thử lại từ danh sách gia đình của bạn',
  'This device is signed into': 'Thiết bị này đang đăng nhập vào',
  'outside your account.': 'ngoài tài khoản của bạn.',
  'Link it to your account': 'Gắn vào tài khoản của bạn',
  'Could not link this family': 'Không gắn được gia đình này',
  '{family} is now part of your account': '{family} đã thuộc tài khoản của bạn',
  'Not {name}? Use a different account': 'Không phải {name}? Dùng tài khoản khác',

  // ── founding a family ─────────────────────────────────────────────────────
  'Start a new family space': 'Lập một gia phả mới',
  'Nhà Nội, Gia đình Nguyễn…': 'Nhà Nội, Gia đình Nguyễn…',
  Found: 'Lập',
  'Founding…': 'Đang lập…',
  '{family} — founded. You are its keeper.': '{family} — đã lập xong. Bạn là người giữ gia phả.',
  'Could not found the family': 'Không lập được gia đình',
  'A brand-new tree with you as its keeper — invite everyone after.':
    'Một gia phả mới tinh, bạn là người giữ — mời cả nhà vào sau.',

  // ── password reset ────────────────────────────────────────────────────────
  'Choose a new password': 'Chọn mật khẩu mới',
  "Your family's keeper sent you this link so you can get back in.":
    'Người giữ gia phả đã gửi liên kết này để bạn vào lại được.',
  'New password': 'Mật khẩu mới',
  'Once more': 'Nhập lại lần nữa',
  'At least 8 characters.': 'Ít nhất 8 ký tự.',
  "I'm not {person}": 'Tôi không phải là {person}',
  'Actually, I am {person}': 'À không, tôi đúng là {person}',
  'This email already has an account — sign in below.':
    'Email này đã có tài khoản — hãy đăng nhập ngay bên dưới.',
  'Set password & sign in': 'Đặt mật khẩu và đăng nhập',
  'Saving…': 'Đang lưu…',
  'The passwords do not match': 'Hai mật khẩu không khớp nhau',
  'This code did not work': 'Mã này không dùng được',
  'Not you? Use a different account': 'Không phải bạn? Dùng tài khoản khác',
  johndoe: 'nguyenvana',
}

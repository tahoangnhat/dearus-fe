# DearUs — Đặc tả yêu cầu sản phẩm

**Phiên bản:** 0.3 · **Trạng thái:** Bản nền để triển khai · **Ngày cập nhật:** 07/12/2026

DearUs là website tiếng Việt để một cặp đôi lưu giữ kỉ niệm trong không gian riêng. Phạm vi triển khai hiện tại gồm frontend React, backend Spring Boot REST API và PostgreSQL.

- Sản phẩm ưu tiên mobile web và thị trường Việt Nam; không làm ứng dụng iOS/Android.
- Hình ảnh và giao diện lấy cảm hứng riêng, không sao chép tác phẩm hoặc mã nguồn có bản quyền.

## 1. Người dùng và tài khoản

- Người dùng có thể đăng ký bằng email, tên hiển thị và mật khẩu; đăng nhập và đăng xuất bằng phiên bảo mật.
- Hồ sơ cá nhân gồm tên hiển thị, ảnh đại diện và ngày sinh tùy chọn. Google/Facebook, xác minh email và quên mật khẩu qua email cần OAuth/SMTP credentials.
- Mỗi tài khoản chỉ thuộc tối đa một cặp đôi đang hoạt động.
- Người dùng quản trị có thể tìm tài khoản, khóa hoặc mở khóa tài khoản với lý do bắt buộc; thao tác được ghi nhật ký.
- Nội dung kỉ niệm riêng không hiển thị trong màn hình quản trị.

## 2. Ghép đôi và khôi phục không gian

- Người chưa ghép đôi có thể tạo liên kết mời dùng một lần. Liên kết hết hạn sau 24 giờ; tạo liên kết mới sẽ vô hiệu liên kết cũ của người mời.
- Khi lời mời được chấp nhận, hai tài khoản được ghép vào cùng một không gian.
- Người nhận có thể từ chối; người mời có thể hủy lời mời đang chờ. Hai phía nhận thông báo trong ứng dụng khi lời mời được xử lý.
- Nếu hai người từng có không gian được lưu trữ trong 30 ngày, hệ thống đưa ra lựa chọn khôi phục. Mỗi người có thể chọn khôi phục hoặc bắt đầu không gian mới; chỉ khôi phục khi cả hai cùng đồng ý.
- Nếu không khôi phục, cặp đôi bắt đầu một không gian mới. Không gian cũ và vật phẩm gắn với không gian đó được giữ đến khi hết 30 ngày, sau đó bị xóa vĩnh viễn.

## 3. Không gian và kỉ niệm

- Mỗi cặp có tên không gian, ảnh bìa, ngày bắt đầu, dòng thời gian kỉ niệm, album ảnh và playlist.
- Kỉ niệm có tiêu đề, ngày, nội dung, địa điểm, phân loại, thẻ, ảnh đính kèm và liên kết nhạc tùy chọn.
- Xóa kỉ niệm sẽ chuyển vào thùng rác trong 14 ngày trước khi xóa vĩnh viễn.
- Playlist hỗ trợ liên kết YouTube và Spotify.
- Cả hai thành viên có quyền xem và sửa kỉ niệm. Người còn lại nhận thông báo trong ứng dụng khi có kỉ niệm mới.

## 4. Ảnh

- Số lượng ảnh trong không gian không bị giới hạn.
- Ảnh được hiển thị trong khung album theo phong cách Instagram; khung giao diện không được làm méo hoặc tự cắt ảnh.
- Backend nén ảnh để giảm dung lượng, giữ nguyên tỉ lệ và không crop. Khung album tham khảo bố cục Instagram nhưng ảnh luôn giữ nguyên tỉ lệ gốc. Bản triển khai hiện giới hạn mỗi tệp ở 15 MB, tải tối đa 30 ảnh mỗi lượt, giới hạn cạnh dài ảnh 2.000 px và tạo thumbnail 480 px.
- Ảnh thuộc không gian cũ được khôi phục cùng không gian nếu cả hai đồng ý trong 30 ngày; nếu không gian hết thời hạn và bị xóa, ảnh bị xóa vĩnh viễn.

## 5. Chia sẻ công khai

- Không gian mặc định ở chế độ riêng tư.
- Một trong hai người có thể bật hoặc tắt trang công khai; không cần cả hai cùng bật đồng ý. Khi tắt, liên kết bị vô hiệu ngay.
- Trang công khai dùng liên kết ngẫu nhiên khó đoán. Người có liên kết xem được toàn bộ kỉ niệm, ảnh, nhạc và vật phẩm đang áp dụng khi chế độ công khai đang bật.
- Có thể tạo lại liên kết để liên kết cũ ngừng hoạt động.
- Trang công khai không cho sửa dữ liệu; khách có thể phát nhạc, kéo/thả ảnh để ngắm album, bấm ảnh để xem lớn và thao tác điều hướng/thu phóng bản đồ. Bố cục kéo ảnh được nhớ trên trình duyệt khách. Trang đặt `noindex`.
- Sticker trả phí “Bản đồ kỉ niệm” cho phép ghim một địa điểm thật bằng tên và tọa độ. Vị trí chỉ xuất hiện trên trang công khai khi sticker đã được mua, đang áp dụng và chế độ công khai đang bật.

## 6. Kết thúc kết nối và xóa tài khoản

- Một người có thể gửi yêu cầu kết thúc kết nối; người còn lại quyết định chấp nhận hoặc từ chối.
- Yêu cầu đang chờ tự hết hạn sau 24 giờ nếu chưa được phản hồi.
- Nếu một người xóa tài khoản, hành động đó được tính là đồng ý kết thúc kết nối. Người còn lại chỉ cần xác nhận hủy kết nối. Nếu trước đó người còn lại đã gửi yêu cầu đang chờ, việc xóa tài khoản được tính là chấp nhận yêu cầu đó.
- Khi kết thúc được xác nhận, không gian được lưu trữ 30 ngày để có thể khôi phục theo quy tắc tại mục 2; trang công khai tắt ngay.

## 7. Cửa hàng vật phẩm

- Admin quản lý sticker và giao diện: tên, mô tả, ảnh, bảng màu/font, giá VND hoặc miễn phí, thứ tự và trạng thái hiển thị. Sticker “Bản đồ kỉ niệm” có tính năng riêng và bắt buộc đặt giá lớn hơn 0.
- Người dùng nhận vật phẩm miễn phí hoặc mua một lần. Một vật phẩm chỉ thuộc không gian đã nhận/mua, không thể chuyển sang không gian khác.
- Khi hai người khôi phục đúng không gian trong 30 ngày, vật phẩm đã sở hữu trở lại cùng không gian. Khi hết thời hạn và không gian bị xóa, quyền sở hữu vật phẩm bị xóa vĩnh viễn.
- Sản phẩm ưu tiên Việt Nam; thanh toán bằng VND qua payOS. API chỉ cấp vật phẩm sau khi xác minh webhook; không lưu dữ liệu thẻ.

## 8. Bảo mật và vận hành

- Dữ liệu nghiệp vụ lưu trong PostgreSQL; thay đổi schema được quản lý bằng Flyway.
- Phiên đăng nhập dùng cookie HttpOnly; các yêu cầu ghi dữ liệu cần CSRF token.
- Ảnh lưu trên vùng lưu trữ riêng, chỉ được truy cập qua API có kiểm tra quyền sở hữu không gian, trừ khi trang công khai đang được bật.
- Tác vụ định kì hết hạn lời mời/yêu cầu và xóa dữ liệu đã quá thời hạn lưu.
- Có thể cấu hình cookie bảo mật, URL frontend, thông tin database và tài khoản quản trị bằng biến môi trường.

## 9. Phần tích hợp cần credentials

PayOS đã có luồng tạo đơn hàng và xác nhận webhook; cần thông tin merchant và đăng ký webhook HTTPS trước khi thanh toán thật hoạt động. Đăng nhập Google/Facebook, xác minh email, quên mật khẩu và thông báo email cần OAuth/SMTP credentials. Thông báo thời gian thực/push không nằm trong website-only scope.

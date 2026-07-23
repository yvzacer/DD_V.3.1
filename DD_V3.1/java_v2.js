// İletişim Formu Gönderim Yönetimi
document.getElementById('contactForm').addEventListener('submit', function(e) {
    e.preventDefault(); // Sayfanın yenilenmesini engeller
    alert('Mesajınız başarıyla iletildi! En kısa sürede dönüş sağlanacaktır.');
    this.reset(); // Giriş alanlarını temizler
});

document.addEventListener("DOMContentLoaded", () => {
    const scrollTopBtn = document.getElementById("scrollTopBtn");
    const progressBar = document.getElementById("progressBar");
    
    // Çemberin toplam çevre uzunluğu (CSS'teki değerle aynı)
    const totalLength = 138.2;

    window.addEventListener("scroll", () => {
        // Kullanıcının ne kadar aşağı kaydırdığını hesaplayalım
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        
        if (docHeight > 0) {
            // Kaydırma oranını yüzdeye vuruyoruz (0 ile 1 arası)
            const scrollPercent = scrollTop / docHeight;
            
            // Turuncu halkanın ne kadarının dolacağını hesaplayıp güncelliyoruz
            const drawLength = totalLength * scrollPercent;
            progressBar.style.strokeDashoffset = totalLength - drawLength;
        }

        // Kullanıcı 300 pikselden fazla aşağı indiyse butonu pürüzsüzce göster
        if (scrollTop > 300) {
            scrollTopBtn.classList.add("active");
        } else {
            scrollTopBtn.classList.remove("active");
        }
    });

    // Butona basıldığında en üste pürüzsüzce ışınlama fonksiyonu
    scrollTopBtn.addEventListener("click", () => {
        window.scrollTo({
            top: 0,
            behavior: "smooth" // Yağ gibi akarak yukarı çıkarır
        });
    });
});

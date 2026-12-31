# MotionTrace | Reabilitasiya gündəliyi

## İlk seans
1. Kompüterdə MotionTrace_Rehab.html faylını aç. Telefonda quraşdırma üçün aşağıdakı mobil versiya lazımdır.
2. Bu gün bölməsində öz planına uyğun günlərə toxun və planı saxla. Bütün seçimləri götürüb saxlasan, plan həmin gündən dayanır.
3. Seans yaz düyməsi ilə tamamladığın hərəkəti qeyd et. Müqayisə üçün hər dəfə eyni addan, oynaqdan və tərəfdən istifadə et. Məşq müddəti, təkrar sayı, ağrı və qeyd könüllüdür.
4. Ölçü əlavə etmək üçün Hərəkət bölməsində Open video və ya ön/arxa kamera seçib Use camera düyməsinə toxun. Eyni məsafə və bucaqdan çək. Oynağı və tərəfi seç. Ölçünü gündəliyə əlavə et düyməsi çəkilişi dayandırır. Təkrar sayını və tarixi yoxla, hərəkətin adını yaz və seansı saxla. Demo gündəliyə əlavə edilmir.
5. Tarixçə bölməsində göstəricini seç. Qrafik həmin göstəricinin olduğu son 7 seansı göstərir. Eyni gün içində sıra qeydiyyat ardıcıllığına əsaslanır.

## Davamlılıq
Son 28 gündə plan günündə ən az bir qeyd həmin günü tamamlanmış sayır. Bu gün boşdursa, sabaha qədər hesablamaya daxil edilmir. Əlavə günlər faizi artırmır. Ardıcıl günlər eyni 28 günlük dövr daxilində son buraxılmış plan günündən sonra sayılır. Boş gün məşqin qeyd edilmədiyini göstərir. Proqram bütün hərəkətlərin yerinə yetirildiyini yoxlamır.

Ritm və amplituda CV-si təkrarlar arasındakı zamanın və 2D bucaq dəyişməsinin standart kənarlaşmasının orta qiymətə faiz nisbətidir. Ən azı 3 tam interval lazımdır. Nöqtə itərsə və ya kadrlar arasında yarım saniyədən böyük boşluq yaranarsa həmin interval atılır. 2D bucaq fərqi bütün keçərli kadrların maksimum və minimum bucaqları arasındakı fərqdir. Tək səhv kadr ona təsir edə bilər. Faizlər sağalma dərəcəsi deyil. Kamera əzələ aktivliyini ölçmür. Ayrı EMG təhlili gündəlikdə saxlanmır. Tətbiq diaqnoz və müalicə təyin etmir.

## Telefonda quraşdırma
pwa qovluğundakı faylları eyni qovluqda ayrıca, etibar etdiyin HTTPS saytında yerləşdir. index.html başlanğıc faylı olmalıdır. sw.js JavaScript, manifest.webmanifest application/manifest+json kimi təqdim olunmalıdır. Şəxsi JSON nüsxəsini sayta yükləmə.
- Android-də ünvanı Chrome ilə açıb menyudan tətbiqi quraşdır və ya ana ekrana əlavə et.
- iPhone-da Safari ilə açıb Paylaş menyusundan Ana ekrana əlavə et seç. Təklif olunarsa veb tətbiq kimi açmağı aktivləşdir.
- Ana ekrandan ilk açılışı internetlə et. “Telefonda quraşdırma və məxfilik” bölməsində “Moti və AI-ni oflayn saxla” düyməsini seç və hazır bildirişini gözlə. Əks halda hər model ilk istifadədə internetlə yüklənir. Kamera üçün icazə lazımdır. Analiz üçün WebAssembly SIMD dəstəyi lazımdır.
- Qeydlər yerli brauzer yaddaşındadır. Avtomatik sinxronizasiya yoxdur. Tarixçə → JSON yüklə ilə mütəmadi nüsxə yarat. Fayl şifrəsizdir. Bərpa hazırkı qeydləri əvəz edir. Brauzer, cihaz və ya sayt ünvanı dəyişəndə nüsxəni yeni tətbiqdə bərpa et.
- Quraşdırma sənədi https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable

## Mənbə kodu
Node.js ilə node test.cjs, node diary.test.cjs və node build.cjs əmrlərini işə sal. Nəticələr MotionTrace_Rehab.html və pwa qovluğudur. Keş versiyası yığım zamanı avtomatik yenilənir. GitHub Pages üçün mənbə kimi GitHub Actions seç. Lokal sınaq üçün node host.cjs üç dəqiqəlik http://127.0.0.1:9003/ serveri açır. Bu ünvan yalnız eyni kompüterdə işləyir.


# MotionTrace — kamera ilə texnika yoxlaması

Hərəkəti ölç → Hərəkət növü → Oturaq vəziyyətdə dizin açılması və ya Dirsəyin bükülməsi. Kameraya yaxın tərəfi seç. Demo süni hərəkəti göstərir və yaddaşa yazılmır. Kameranı aç və ya Video seç. Bir nəfəri sabit kamera ilə yandan çək. Bir saniyə başlanğıc mövqeyində gözlə. Ancaq öz məşq planına uyğun hərəkət et. Texnika faizi üçün hərəkətini artırma. Nəticəyə bax, seansı bitir, gündəliyə əlavə et və saxla.

MediaPipe Pose Lite oynaqların görünən 2D koordinatlarını təxmin edir. Prototipin qaydaları yalnız başlanğıc mövqeyindən bir neçə yayınmanı yoxlayır. Gövdə və budun müstəviyə görə, yuxarı qolun isə gövdəyə görə meyli müqayisə olunur. Ekranda canlı sarı kəsik xətt ilkin istiqaməti, ayrıca sxem nümunəni göstərir. Gündəlik faiz bütün saxlanan qiymətləndirilmiş təkrarlar içində yoxlanılan yayınma görünməyənlərin payıdır. Əl ilə daxil edilən təkrar sayı bu faizi dəyişmir.

İzləmə 0,45 saniyədən çox kəsildikdə, nöqtə itdikdə və ya görünən seqment uzunluğu kəskin dəyişdikdə davam edən cəhd dayandırılır. Başlanğıc mövqeyi yenidən tutulmalıdır. Qısa və kiçik hərəkətlər tanınmaya bilər. Ekrandakı “Nə yoxlanılır?” bölməsində sınaq hədləri verilib. Sistem səhv istiqaməti, gizlənmiş oynağı və ya kompensasiyanı həmişə aşkarlaya bilmir. Əzələ, yük, ağrı və sağalma nəticəsi kameradan ölçülmür. Bu klinik sınaqdan keçmiş vasitə deyil.

## Mənbələr
- https://www.opalreturntowork.nhs.uk/exercises/seated-knee-extension/
- https://www.southtees.nhs.uk/resources/elbow-rom/
- https://pubmed.ncbi.nlm.nih.gov/37943887/

Mənbələr hərəkətlərin ümumi təsviri və kamera məhdudiyyətləri üçündür. Proqramdakı hədlər müəllifin sınaq parametrləridir. node form.test.cjs ilə sintetik testləri işə sal.

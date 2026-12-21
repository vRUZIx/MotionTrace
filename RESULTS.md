# MotionTrace — sınaq qeydləri

## Eyni hərəkət niyə başqa bucaq kimi görünür?
İki xəttin yaratdığı 120° bucağı şaquli ox ətrafında çevirdik. Sadə ortoqrafik proyeksiyada üfüqi koordinat cos(yaw) ilə vurulur. Üç nöqtə də görünsə belə, 2D ölçü dəyişir.

| Dönmə | Ekranda ölçü | Mütləq xəta |
|---|---|---|
| 0° | 120° | 0° |
| 30° | 112,6° | 7,4° |
| 45° | 101,5° | 18,5° |
| 60° | 81,8° | 38,2° |
| 75° | 48,3° | 71,7° |

Bu bir sintetik nümunədir. Real videoya bu rəqəmlərlə düzəliş etmək olmaz. Tətbiqdəki sürgü ilə təcrübəni təkrarlamaq mümkündür. Çəkilişlər arasında kameranın mövqeyini sabit saxla.

## Nöqtə itəndə sayğac necə davranır?
Eyni üç süni dövrü saniyədə 5, 10, 15, 30 nümunə ilə sınadıq. Tam siqnalda hər dəfə 3 dövr, 5–6,5 saniyə arasında nöqtə itəndə isə 2 dövr sayıldı. Sayğac boşluğu tamamlanmış hərəkət kimi təxmin etmir. Nəticədə əsl hərəkət sayı az göstərilə bilər.

## Qəfil sıçrayış təkrar kimi görünürmü?
165°, 85° və 165° dəyərlərinin hərəsini 40 ms intervalla üç dəfə verdik. Köhnə sayğac 1, sıçrayış filtri ilə 0 dövr saydı. Bu, süni ssenaridir. Sürətli real hərəkətlərdə filtrin yanlış rədd etmə payını hələ bilmirik.

## Oynaq dəyişəndə nəticələr itirmi?
Əvvəlki versiyada bəli. İndi 12 kanal müstəqil saxlanır. Google MediaPipe pose.jpg test şəklinin təkrarı ilə yaradılan videonun 39 emal edilmiş kadrında sol diz və sol çiyin üçün 39 ölçü, sağ bilək üçün 0 ölçü alındı. Biləkdə seqment qısa idi. Seçimləri dəyişib ilkin tarixçəyə qayıtdıq. Tək şəkil əsasında bu sınaq hərəkət dəqiqliyini göstərmir.

## Əzələ faizini niyə videodan hesablamırıq?
Eyni hərəkətdə əzələ aktivliyi müxtəlif ola bilər. Proqram yalnız xarici EMG ölçməsinin normallaşdırılmış yekununu qəbul edir. Eyni hərəkət, faza və zaman pəncərəsini müqayisə et. Orta %MVC-ni hər əzələnin öz istinadına görə sırala. Pik ayrıca göstərilir. Başqa əzələ ilə müqayisədə daha çox qüvvə nəticəsi çıxarma. İstinad aralığı yalnız uyğun protokolu bilən mütəxəssisdən gəlməlidir.

## Növbəti sınaq
İcazəli hərəkətli videolarla ayrı-ayrı bucaqlardan çəkilişlər aparmaq, əl ilə işarələnmiş eyni kadrlarla müqayisə etmək, hər oynaq üçün bucaq xətasını, yararsız kadr payını və təkrar fərqini ayrıca hesablamaq lazımdır. Bilək üçün ayrıca əl modeli, fərqli işıqlandırma və qismən örtülməni ayrıca sına. Real EMG və ya klinik nəticə hələ yoxlanmayıb.


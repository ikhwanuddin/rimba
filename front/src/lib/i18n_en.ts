/* RIMBA: English interface texts, keyed by the Indonesian text in the code (see i18n.ts). */
const EN: Record<string, string> = {
  // player (0.7)
  Spasi: "Space",
  "putar/jeda": "play/pause",
  "Ulang terus": "Loop",
  "Kecepatan putar": "Playback speed",
  // pagination (0.8)
  "Halaman {p} dari {n}": "Page {p} of {n}",
  "Total: {n}": "Total: {n}",
  "{a}–{b} dari {n}": "{a}–{b} of {n}",
  Halaman: "Pages",
  "Per halaman": "Per page",
  Semua: "All",
  "Halaman sebelumnya": "Previous page",
  "Halaman berikutnya": "Next page",
  // theme (0.6)
  "Mode tampilan": "Appearance",
  Terang: "Light",
  Gelap: "Dark",
  Sistem: "System",
  // project page (0.4)
  "{done} dari {total} klip selesai": "{done} of {total} clips done",
  Ubah: "Edit",
  Ringkas: "Show less",
  "Cari label": "Search labels",
  "Tampilkan semua ({n})": "Show all ({n})",
  // login, profile, errors
  "Nama pengguna atau kata sandi salah": "Wrong username or password",
  "Nama pengguna": "Username",
  "Kata sandi": "Password",
  Masuk: "Log in",
  "Belum punya akun?": "No account yet?",
  "Hubungi pengelola proyek": "Contact the project manager",
  Profil: "Profile",
  "Profil kamu": "Your profile",
  "Nama tampil di bagian atas halaman. Nama pengguna dipakai untuk masuk dan tidak bisa diubah di sini.":
    "Your name appears at the top of the page. The username is used to log in and cannot be changed here.",
  "Ganti kata sandi": "Change password",
  "Kata sandi baru": "New password",
  "Ulangi kata sandi baru": "Repeat new password",
  "Minimal 8 karakter": "At least 8 characters",
  "Minimal 8 karakter.": "At least 8 characters.",
  "Simpan kata sandi": "Save password",
  Admin: "Admin",
  "Informasi akun": "Account details",
  "Nama tampil muncul di bagian atas halaman dan di dasbor.":
    "Your display name appears at the top of the page and on the dashboard.",
  "Nama tampil": "Display name",
  "Belum diisi": "Not set",
  "Dipakai untuk masuk, tidak bisa diubah.":
    "Used to log in; it cannot be changed.",
  Keamanan: "Security",
  "Ganti kata sandi kapan saja. Minimal 8 karakter.":
    "Change your password at any time. At least 8 characters.",
  "Kata sandi tidak sama": "Passwords do not match",
  "Kata sandi diganti.": "Password changed.",
  Simpan: "Save",
  Keluar: "Log out",
  "Ada yang tidak beres": "Something went wrong",
  "Coba lagi": "Try again",
  "Kembali ke Beranda": "Back to Home",
  "Halaman ini gagal dimuat. Coba lagi, atau kabari pengelola proyek dengan menyertakan pesan di bawah ini:":
    "This page failed to load. Try again, or tell the project manager and include the message below:",
  "Halaman tidak ditemukan": "Page not found",
  "Alamat ini tidak ada atau sudah dipindah.":
    "This address does not exist or has moved.",
  "Catatan:": "Note:",

  // top bar
  Beranda: "Home",
  Tentang: "About",
  Kelola: "Manage",
  "1. Rekaman audio": "1. Audio recordings",
  "File audio yang terdaftar di server. Bahan untuk membuat proyek.":
    "Audio files registered on the server. Material for making projects.",
  "2. Proyek anotasi": "2. Annotation projects",
  "Pekerjaan anotasi: klip yang ditanyakan, label, petunjuk, dan jawaban.":
    "Annotation work: the clips asked about, labels, instructions and answers.",
  "Ganti bahasa": "Change language",

  // about
  "RIMBA adalah platform anotasi bioakustik untuk rekaman suara hutan hujan Indonesia dan Asia Tenggara: mesin mendeteksi suara, manusia memastikan. Proyek pertamanya Way Canguk, Taman Nasional Bukit Barisan Selatan, Lampung, dengan rekaman dari perekam multikanal MAARU. Bagian dari proyek PhD di Dyson School of Design Engineering, Imperial College London, bersama Wildlife Conservation Society – Indonesia Program.":
    "RIMBA is a bioacoustic annotation platform for rainforest sound recordings from Indonesia and Southeast Asia: machines detect the sounds, people confirm them. Its first project is Way Canguk, Bukit Barisan Selatan National Park, Lampung, with recordings from MAARU multichannel recorders. Part of a PhD project at the Dyson School of Design Engineering, Imperial College London, with the Wildlife Conservation Society – Indonesia Program.",
  "Asal-usul": "Origins",
  "Arah pengembangan": "Where RIMBA is heading",
  "RIMBA berkembang mengikuti kebutuhan penelitian. Fitur Whombat yang sekarang disembunyikan tetap ada di kode dan bisa dihidupkan lagi saat diperlukan.":
    "RIMBA grows with the needs of the research. Whombat features that are hidden for now remain in the code and can be switched back on when needed.",
  "Sekarang: Validasi Deteksi Way Canguk":
    "Now: Way Canguk Detection Validation",
  "Klip 6 detik dari deteksi BirdNET, dari mono dan dari beam, diambil per kelas skor lalu diacak dalam satu antrean, jadi anotator tidak tahu asal klipnya. Hasilnya precision per metode per rentang skor dan ambang skor per metode. Rancangan sampelnya dimatangkan bersama tim WCS.":
    "6-second clips of BirdNET detections, from mono and from the beams, sampled per score band and shuffled in one queue, so annotators do not know where a clip came from. The result is precision per method per score range and a score threshold per method. The sampling design is being settled with the WCS team.",
  "Anotasi Penuh di RIMBA": "Full Annotation in RIMBA",
  "Tahap Anotasi Penuh Way Canguk (85 rekaman pagi didengar utuh) dikerjakan tim WCS di Raven, dengan kotak usulan otomatis sebagai titik awal. Berikutnya tahap ini dikerjakan di RIMBA, termasuk impor tabel Raven dan kotak usulan.":
    "The Way Canguk Full Annotation stage (85 dawn recordings listened to in full) was done by the WCS team in Raven, starting from automatic candidate boxes. Next, this stage moves into RIMBA, including import of Raven tables and candidate boxes.",
  "Mutu jawaban": "Answer quality",
  "Setiap jawaban Tidak yakin sudah menyimpan alasannya, dan setiap Tidak menyimpan apa yang sebenarnya terdengar, sehingga salah deteksi bisa dipisah menjadi spesies lain, bukan burung, atau tanpa suara. Laporan admin sudah mendaftarnya beserta klipnya; berikutnya halaman diskusi klip Tidak yakin bersama tim, dikelompokkan menurut alasannya.":
    "Every Not sure answer already stores its reason, and every No stores what was actually heard, so false detections split into another species, not a bird, or no sound. The admin report lists them with their clips; next, a page where the team discusses Not sure clips, grouped by reason.",
  "Evaluasi model": "Model evaluation",
  "Analisis Anotasi Penuh (PR-AUC per spesies pada skala jendela, rekaman, dan titik, mengikuti Metcalf dkk. 2026) masih berjalan sebagai skrip di luar RIMBA. Berikutnya fitur evaluasi Whombat dihidupkan lagi: deteksi BirdNET lalu Perch, precision, recall, dan ambang skor per spesies.":
    "The Full Annotation analysis (PR-AUC per species at window, recording and point scale, after Metcalf et al. 2026) still runs as scripts outside RIMBA. Next, Whombat's evaluation features come back: BirdNET and then Perch detections, precision, recall and score thresholds per species.",
  "Nama spesies lokal": "Local species names",
  "Padanan nama spesies dari tabel WCS ke label BirdNET sudah dibuat untuk Way Canguk, termasuk spesies yang dipecah sesudah taksonomi BirdNET. Berikutnya nama Indonesia, nama ilmiah, dan nama BirdNET dalam satu daftar spesies per situs di RIMBA.":
    "A crosswalk from the species names in the WCS tables to BirdNET labels exists for Way Canguk, including species split after the BirdNET taxonomy. Next, Indonesian, scientific and BirdNET names in one species list per site inside RIMBA.",
  "Audio multikanal dan spasial": "Multichannel and spatial audio",
  "Perekam MAARU merekam dengan larik mikrofon, dan deteksi beam memakai 274 arah. Berikutnya memutar tiap kanal dan beam, menampilkan arah datang suara, dan peta titik rekam.":
    "MAARU recorders use a microphone array, and beam detections use 274 directions. Next, playing each channel and beam, showing where a sound came from, and mapping the recording points.",
  "Situs dan lembaga lain": "More sites and partners",
  "Proyek untuk hutan lain di Indonesia dan Asia Tenggara, dengan peran admin per proyek.":
    "Projects for other forests in Indonesia and Southeast Asia, with admin roles per project.",
  "Latihan anotator": "Annotator practice",
  "Sesi latihan dari klip yang sudah terverifikasi, supaya anggota tim baru cepat mengenali suara.":
    "Practice sessions from verified clips, so new team members learn the sounds quickly.",
  "Terbuka dan bisa dirujuk": "Open and citable",
  "Kode RIMBA terbuka di GitHub dengan rilis bertag. Jawaban beserta stratanya bisa diunduh sebagai CSV dari laporan admin. Berikutnya DOI untuk tiap rilis dan ekspor ke tabel seleksi Raven.":
    "RIMBA's code is open on GitHub with tagged releases. Answers with their strata download as CSV from the admin report. Next, a DOI for each release and export to Raven selection tables.",

  "RIMBA dibangun di atas": "RIMBA is built on",
  "0.9.0 karya Santiago Martínez Balvanera dkk., alat anotasi audio sumber terbuka berlisensi GPL-3.0. RIMBA memakai lisensi yang sama;":
    "0.9.0 by Santiago Martínez Balvanera et al., an open-source audio annotation tool licensed under GPL-3.0. RIMBA uses the same licence;",
  "kode sumbernya terbuka": "its source code is open",
  ". Yang berbeda dari Whombat:": ". What differs from Whombat:",
  "Satu pertanyaan per klip": "One question per clip",
  "Halaman anotasi hanya menanyakan apakah suara di dalam kotak adalah spesies yang tertulis. Jawabannya Ya, Tidak, atau Tidak yakin (tombol 1, 2, 3). Tidak yakin selalu disertai alasannya, dipilih atau diketik. Tidak selalu disertai apa yang sebenarnya terdengar: nama spesies (dipilih atau diketik, dengan saran dari isian terakhirmu), burung yang tidak dikenal, bukan suara burung, atau tidak ada suara. Label kotak tidak diubah.":
    "The annotation page only asks whether the sound in the box is the species written on it. The answer is Yes, No or Not sure (keys 1, 2, 3). Not sure always comes with its reason, picked or typed. No always comes with what was actually heard: a species name (picked or typed, with suggestions from your recent entries), an unknown bird, not a bird sound, or no sound. The box label is never changed.",
  "Antrean klip bersama": "Shared clip queue",
  "Setiap anotator mendapat klip berikutnya yang belum dijawab dan tidak sedang dibuka orang lain, jadi satu klip dijawab satu orang. Klip yang dibuka tetapi tidak dijawab dalam 30 menit kembali ke antrean.":
    "Each annotator gets the next clip that is unanswered and not open by someone else, so each clip is answered by one person. A clip opened but not answered within 30 minutes goes back to the queue.",
  "Daftar diskusi": "Discussion list",
  "Jumlah jawaban Tidak yakin tampil di beranda sebagai bahan diskusi bersama tim.":
    "The number of Not sure answers shows on the home page, for discussion with the team.",
  "Progres tim, jawabanmu, jawaban per hari, dan perkiraan kapan semua klip selesai.":
    "Team progress, your answers, answers per day, and an estimate of when all clips will be done.",
  Tampilan: "Interface",
  "Bahasa Indonesia dan Inggris, warna label yang mudah dibaca, dan menu admin yang disembunyikan dari anotator.":
    "Indonesian and English, easy-to-read label colours, and admin menus hidden from annotators.",
  "Jawaban disimpan di server proyek dan dicadangkan setiap hari. Situs hanya bisa dibuka oleh email yang terdaftar.":
    "Answers are stored on the project server and backed up every day. Only registered email addresses can open the site.",

  // home dashboard
  "Halo,": "Hello,",
  "Memuat proyek…": "Loading projects…",
  "Belum ada proyek anotasi.": "No annotation projects yet.",
  "Buka proyek →": "Open project →",
  "Lanjutkan anotasi →": "Continue annotating →",
  "Mulai anotasi →": "Start annotating →",
  "progres tim": "team progress",
  "Jawaban tim": "Team answers",
  Jawabanmu: "Your answers",
  "dari {n} klip": "of {n} clips",
  "dari {n} jawaban tim": "of {n} team answers",
  "Hari ini": "Today",
  "seluruh tim": "whole team",
  "tim: {n}": "team: {n}",
  "Sisa klip": "Clips left",
  "Perlu didiskusikan": "To discuss",
  "jawaban tidak yakin": "not sure answers",
  "jawabanmu tidak yakin": "your not sure answers",
  "Komposisi jawaban": "Answer mix",
  "Per anotator": "Per annotator",
  "Belum ada jawaban.": "No answers yet.",
  "semua klip sudah terjawab": "all clips answered",
  "belum ada jawaban 7 hari terakhir": "no answers in the last 7 days",
  "± {n} hari lagi pada laju 7 hari terakhir":
    "± {n} more days at the last 7 days' pace",
  "Klip terjawab per hari (14 hari, WIB)":
    "Clips answered per day (14 days, WIB)",
  "{day}: {n} klip (kamu {mine})": "{day}: {n} clips (you {mine})",
  "Klip terjawab per 2 jam (14 hari, WIB)":
    "Clips answered per 2 hours (14 days, WIB)",
  "{day}, {from}–{to}: {n} klip": "{day}, {from}–{to}: {n} clips",
  "{day}: {n} klip": "{day}: {n} clips",
  "{m} · skor {a}–{b}: {k} dari {n} benar ({p}, 95% CI {lo}–{hi})":
    "{m} · score {a}–{b}: {k} of {n} correct ({p}, 95% CI {lo}–{hi})",
  "belum cukup jawaban ({n} dari minimal {m})":
    "not enough answers yet ({n} of at least {m})",
  "semua jawaban sama, belum bisa dibuat kurva":
    "all answers are the same, no curve yet",
  "jawaban terpisah sempurna oleh skor, kurva tidak stabil":
    "answers split perfectly by score, the curve is unstable",
  "peluang benar tidak naik dengan skor":
    "the chance of being correct does not rise with the score",
  "sudah ≥ {p} di semua skor": "already ≥ {p} at every score",
  "tidak tercapai": "not reached",
  "skor ≥ {s}": "score ≥ {s}",
  "(di luar skor yang dijawab, maks {s})":
    "(beyond the answered scores, max {s})",
  Skor: "Score",
  "Belum ada jawaban untuk klip sampel musim (2a).":
    "No answers yet for season-sample clips (2a).",
  "Peluang benar ≥ {p} mulai:": "Chance of being correct ≥ {p} from:",
  "Lihat tabel (benar/terjawab per kelas)":
    "Show table (correct/answered per class)",
  "95% CI": "95% CI",
  "Rentang lebih dari ±{w} poin: angka presisi ini belum mantap, tunggu jawaban lebih banyak":
    "Interval wider than ±{w} points: this precision is not settled yet, wait for more answers",
  "belum mantap": "not settled",
  "Dihitung salah": "Counted as wrong",
  "analisis utama": "main analysis",
  Dibuang: "Left out",
  "uji sensitivitas": "sensitivity check",
  "Jawaban Tidak yakin:": "Not sure answers:",
  "Berlaku untuk tabel presisi dan kurva di bawah.":
    "Applies to the precision table and the curves below.",
  "Presisi = Ya ÷ (Ya + Tidak + Tidak yakin): Tidak yakin dihitung salah.":
    "Precision = Yes ÷ (Yes + No + Not sure): Not sure counts as wrong.",
  "Presisi = Ya ÷ (Ya + Tidak): Tidak yakin dibuang.":
    "Precision = Yes ÷ (Yes + No): Not sure is left out.",
  "Ini presisi sampel (2a dan 2b digabung, tiap kelas skor berbobot sama), belum presisi seluruh klaim BirdNET. 95% CI = rentang Wilson. Tanda ⚠ = Tidak yakin di atas {p}% (aturan Petry et al. 2026).":
    "This is the precision of the sample (2a and 2b together, every score class weighted the same), not yet the precision of all BirdNET claims. 95% CI = Wilson interval. ⚠ = Not sure above {p}% (Petry et al. 2026 rule).",
  "Presisi menurut skor BirdNET": "Precision by BirdNET score",
  "Hanya klip sampel musim (2a). Titik = bagian jawaban benar per kelas skor 0,05 (arahkan kursor untuk angka dan CI); garis = regresi logistik pada logit skor (Wood & Kahl 2024); garis putus-putus = target. Angka pantauan selama anotasi, bukan hasil akhir.":
    "Season-sample clips (2a) only. Dots = share of correct answers per 0.05 score class (hover for numbers and CI); line = logistic regression on the logit of the score (Wood & Kahl 2024); dashed line = target. Numbers for monitoring during annotation, not final results.",
  "Target peluang benar": "Target chance of being correct",
  "{m} · skor {a}–{b}: {k} dari {n} Tidak yakin ({p}, 95% CI {lo}–{hi})":
    "{m} · score {a}–{b}: {k} of {n} not sure ({p}, 95% CI {lo}–{hi})",
  "belum ada Tidak yakin": "no Not sure answers yet",
  "semua jawaban Tidak yakin": "every answer is Not sure",
  "model: {a} di skor {s1} → {b} di skor {s2}":
    "model: {a} at score {s1} → {b} at score {s2}",
  "turun dengan skor: mirip klaim salah, mendukung aturan dihitung salah (Petry)":
    "falls with the score: like a false claim, supports counting it as wrong (Petry)",
  "belum terlihat tren dengan skor: condong ke aturan dibuang (Navine), kalau jawaban sudah banyak":
    "no trend with the score yet: leans towards leaving it out (Navine), once there are many answers",
  "naik dengan skor: tidak cocok dengan kedua hipotesis, perlu dicek":
    "rises with the score: fits neither hypothesis, needs a look",
  "kemiringan logit {b}, 95% CI {lo} s/d {hi}":
    "logit slope {b}, 95% CI {lo} to {hi}",
  "{p} Tidak yakin dari {n} jawaban;": "{p} not sure of {n} answers;",
  "tanpa alasan": "no reason",
  "diketik sendiri": "typed by the annotator",
  Alasan: "Reason",
  "% Tidak yakin menurut skor (semua spesies, klip 2a)":
    "% Not sure by score (all species, 2a clips)",
  "Alasan Tidak yakin per metode (semua klip, 2a dan 2b)":
    "Not sure reasons per method (all clips, 2a and 2b)",
  "Diagnostik Tidak yakin": "Not sure diagnostics",
  "Dilaporkan saja, tidak mengubah aturan yang dipakai. Kalau Tidak yakin makin jarang saat skor naik, ia berperilaku seperti klaim salah (mendukung dihitung salah, Petry et al. 2026); kalau datar, ia tidak terkait skor (mendukung dibuang, Navine et al. 2024).":
    "Reported only, it does not change the rule in use. If Not sure gets rarer as the score rises, it behaves like a false claim (supports counting it as wrong, Petry et al. 2026); if flat, it is unrelated to the score (supports leaving it out, Navine et al. 2024).",
  'Porsi "samar / jauh" yang lebih besar di satu metode bisa menandakan suaranya lebih lemah (SNR lebih rendah) di metode itu.':
    'A larger share of "faint / distant" in one method can mean the sounds are weaker (lower SNR) in that method.',
  sedikit: "fewer",
  banyak: "more",
  total: "total",
  klip: "clips",
  kamu: "you",
  jawabanmu: "yours",
  tim: "team",
  ya: "yes",
  tidak: "no",
  "tidak yakin": "not sure",
  Ya: "Yes",
  Tidak: "No",
  "Tidak yakin": "Not sure",

  // annotator page
  "Apakah suara di dalam kotak adalah": "Is the sound in the box a",
  'Jawaban tersimpan: "{a}".': 'Answer saved: "{a}".',
  "Kamu sudah menjawab {mine} · sisa proyek {left} dari {total}":
    "You have answered {mine} · project left {left} of {total}",
  "← Sebelumnya": "← Previous",
  "Berikutnya →": "Next →",
  "Tutup petunjuk": "Close instructions",
  Petunjuk: "Instructions",
  "Memuat klip…": "Loading clip…",
  "Tidak ada klip tersisa untukmu. Terima kasih!":
    "No clips left for you. Thank you!",
  "Klip ini sudah dialihkan ke anotator lain karena terlalu lama dibuka. Lanjut ke klip berikutnya.":
    "This clip was passed to another annotator because it was open too long. Moving on to the next clip.",
  "Gagal mengambil klip berikutnya. Coba muat ulang halaman.":
    "Could not get the next clip. Try reloading the page.",
  "Gagal menyimpan jawaban. Coba lagi.":
    "Could not save the answer. Try again.",
  "(tanpa label)": "(no label)",
  "Kenapa? Pilih salah satu atau ketik alasanmu.":
    "Why? Pick one or type your reason.",
  "← Kembali": "← Back",
  "Catatan disimpan.": "Note saved.",
  "Catatan dihapus.": "Note deleted.",
  "Catatan diperbarui.": "Note updated.",
  masalah: "issue",
  Lihat: "See",
  "Pilih simpan sebagai catatan atau tandai sebagai masalah.":
    "Save it as a note, or flag it as an issue.",
  "kenapa? Pilih salah satu atau ketik alasanmu.":
    "why? Pick one or type your reason.",
  "atau ketik alasan lain…": "or type another reason…",
  "Suara samar / jauh": "Faint / distant sound",
  "Tumpang tindih dengan suara lain": "Overlaps with other sounds",
  "Mirip spesies lain": "Similar to another species",
  samar: "faint",
  "tumpang tindih": "overlapping",
  "mirip spesies lain": "similar to another species",
  Kembali: "Back",
  "Kalau bukan {s}, apa yang terdengar di dalam kotak?":
    "If not {s}, what is heard inside the box?",
  "Burung lain, spesiesnya tidak tahu": "Another bird, species unknown",
  "Bukan suara burung": "Not a bird sound",
  "Tidak ada suara di kotak": "No sound in the box",
  "atau ketik nama spesies yang terdengar…": "or type the species heard…",
  "pernah kamu pakai": "used by you before",
  "Catatan (opsional)": "Note (optional)",
  "Belum ada kotak terpilih; klik kotak untuk melihat detailnya.":
    "No box selected; click a box to see its details.",

  // admin annotation view
  "Label berkas": "File labels",
  "Klip sebelumnya": "Previous clip",
  "Ke klip sebelumnya. Keadaan klip ini tetap tersimpan.":
    "Go to the previous clip. This clip's state stays saved.",
  "Klip berikutnya": "Next clip",
  "Ke klip berikutnya. Keadaan klip ini tetap tersimpan.":
    "Go to the next clip. This clip's state stays saved.",
  "Pilih kotak": "Select box",
  "Mode pilih: klik kotak untuk memilihnya.":
    "Select mode: click a box to select it.",
  "Tambah kotak": "Add box",
  "Mode gambar kotak: klik di spektrogram untuk membuat kotak baru.":
    "Draw mode: click on the spectrogram to make a new box.",
  "Hapus kotak": "Delete box",
  "Hapus {v}": "Remove {v}",
  "Mode hapus: klik kotak untuk menghapusnya.":
    "Delete mode: click a box to delete it.",
  Perbesar: "Zoom",
  "Mode perbesar: tarik persegi untuk memperbesar bagian spektrogram.":
    "Zoom mode: drag a rectangle to zoom into part of the spectrogram.",
  "Putar/jeda": "Play/pause",
  "Putar atau jeda audio": "Play or pause the audio",
  "Cari klip": "Find clip",
  "Cari klip lewat UUID-nya: tempel lalu tekan Enter.":
    "Find a clip by its UUID: paste it and press Enter.",
  "UUID klip": "Clip UUID",
  "ID klip": "Clip ID",
  "untuk menyalin": "to copy",
  "ID klip disalin": "Clip ID copied",
  Sekarang: "Current",
  "Klip tidak ditemukan": "Clip not found",
  "Petunjuk anotator": "Annotator instructions",
  "Progres:": "Progress:",
  "Sisa:": "Left:",
  "Peta klip": "Clip map",
  Peta: "Map",
  "Saring klip": "Filter clips",
  "Label yang dipilih di sini otomatis menempel ke kotak baru.":
    "Labels picked here are added to new boxes automatically.",
  "Palet label": "Label palette",
  "Hapus semua label": "Remove all labels",

  // projects
  "Proyek anotasi": "Annotation projects",
  "Pekerjaan anotasi: klip yang ditanyakan ke anotator, label yang boleh dipakai, petunjuk, dan semua jawaban. Dibuat dari rekaman audio.":
    "Annotation work: the clips asked to annotators, the labels they may use, instructions and all answers. Made from audio recordings.",
  Ringkasan: "Overview",
  Anotasi: "Annotate",
  "Tambah klip": "Add clips",
  Label: "Labels",
  Cari: "Search",
  "Cari...": "Search...",
  Unduh: "Download",
  "Yakin mau menghapus proyek ini?":
    "Are you sure you want to delete this project?",
  "Hapus proyek": "Delete project",
  "Tindakan ini tidak bisa dibatalkan. Semua anotasi dan jawaban di proyek ini ikut terhapus.":
    "This cannot be undone. All annotations and answers in this project are deleted too.",
  "Lanjutkan?": "Continue?",
  Batal: "Cancel",
  Hapus: "Delete",
  Nama: "Name",
  "Beri nama proyek anotasi ini.": "Give this annotation project a name.",
  Deskripsi: "Description",
  Dibuat: "Created",
  "Jelaskan tujuan proyek ini": "Describe the purpose of this project",
  "Tulis petunjuk untuk anotator.": "Write instructions for annotators.",
  "Buat proyek": "Create project",
  "Pilih berkas proyek untuk diimpor": "Select a project file to import",
  "Berkas harus berformat AOEF": "The file must be in AOEF format",
  Impor: "Import",
  "Buat proyek anotasi": "Create annotation project",
  "Buat baru": "Create new",
  "Impor proyek anotasi": "Import annotation project",
  "Untuk membuat proyek baru, klik tombol":
    "To create a new project, click the button",
  "Masalah proyek": "Project issues",
  "Masalah klip terbaru": "Latest clip issues",
  "Masalah kotak terbaru": "Latest box issues",
  "Tidak ada masalah tercatat.": "No issues recorded.",
  "Progres anotasi": "Annotation progress",
  "Proyek ini belum punya klip. Tambahkan lewat tombol":
    "This project has no clips yet. Add them with the button",
  "di atas.": "above.",
  "Belum dijawab": "Unanswered",
  "Perlu ditinjau": "Needs review",
  Selesai: "Done",
  Diverifikasi: "Verified",
  "Total klip:": "Total clips:",
  "Label proyek": "Project labels",
  "memberi makna pada anotasi. Lihat label proyek ini atau tambahkan bila perlu.":
    "give annotations meaning. See this project's labels or add more when needed.",
  "Label bisa ditambah lagi kapan saja.": "Labels can be added at any time.",
  "Tambah label": "Add labels",
  "Cari label di bawah, lalu klik untuk menambahkannya.":
    "Search labels below, then click one to add it.",
  "Buat label baru bila perlu, tapi jangan dobel makna.":
    "Create new labels when needed, but avoid duplicate meanings.",
  "Label terpilih": "Selected labels",
  "label terpilih, bisa dipakai anotator.":
    "selected labels, available to annotators.",
  "Cari label yang sudah dipilih. Klik label untuk melepasnya.":
    "Search the selected labels. Click a label to remove it.",
  'Label yang dipakai di proyek ini. "Klip" = jumlah klip berlabel itu, "Kotak" = jumlah kotak berlabel itu.':
    'Labels used in this project. "Clips" = clips with that label, "Boxes" = boxes with that label.',
  "Belum ada label di proyek ini.": "No labels in this project yet.",
  Ada: "There are",
  "label di proyek ini.": "labels in this project.",
  "Belum ada label pada anotasi di proyek ini.":
    "No labels on annotations in this project yet.",
  Klip: "Clips",
  Kotak: "Boxes",
  "Di sini klip ditambahkan ke proyek anotasi: pilih kumpulan rekaman, saring berkasnya bila perlu, lalu atur cara memotong klip.":
    "Add clips to the annotation project here: choose a recording set, filter its files if needed, then set how to cut clips.",
  "Pilih rekaman audio": "Choose audio recordings",
  "Pilih kumpulan rekaman sumber klip.":
    "Choose the recording set to take clips from.",
  "Pilih berkas": "Choose files",
  "Pilih berkas yang akan dipotong jadi klip. Bisa disaring dan diambil sebagian.":
    "Choose the files to cut into clips. You can filter them and take a subset.",
  "Saring berkas": "Filter files",
  "Ambil sebagian berkas lewat saringan.":
    "Take a subset of files with filters.",
  "Tambah saringan": "Add filter",
  "Ambil sebagian berkas": "Take a subset of files",
  "Batas jumlah berkas; diambil acak, semua kalau kosong.":
    "Maximum number of files, picked at random; all if empty.",
  "Maksimum jumlah berkas": "Maximum number of files",
  "Pemotongan klip": "Clip cutting",
  "Atur cara memotong klip dari berkas terpilih.":
    "Set how clips are cut from the chosen files.",
  "Potong jadi klip": "Cut into clips",
  "Nyalakan untuk memotong berkas jadi klip pendek; matikan untuk memakai seluruh berkas sebagai satu klip.":
    "Turn on to cut files into short clips; turn off to use each whole file as one clip.",
  "Panjang klip": "Clip length",
  "Panjang tiap klip, dalam detik.": "Length of each clip, in seconds.",
  "Tumpang tindih": "Overlap",
  "Tumpang tindih antar klip, dalam detik.":
    "Overlap between clips, in seconds.",
  "Ambil sebagian klip": "Take a subset of clips",
  "Batas klip per berkas; diambil acak, semua kalau kosong.":
    "Maximum clips per file, picked at random; all if empty.",
  "Maksimum klip per berkas": "Maximum clips per file",
  "Pilih kumpulan rekaman dulu.": "Choose a recording set first.",
  "Rekaman terpilih:": "Chosen recordings:",
  "Berkas terpilih:": "Chosen files:",
  "Klip yang ditambahkan:": "Clips to add:",
  "Kalau pilihan sudah pas, klik tombol di bawah untuk menambahkan klip ke proyek.":
    "When the choices look right, click the button below to add the clips to the project.",
  "Tambahkan klip": "Add clips",
  "Detail proyek": "Project details",
  "Catatan klip": "Clip notes",
  "Belum ada catatan": "No notes yet",
  "Label klip": "Clip labels",
  "Belum ada label di klip ini.": "No labels on this clip yet.",

  // recordings
  "Rekaman audio": "Audio recordings",
  "File audio yang terdaftar di server, dikelompokkan per kumpulan. Bahan untuk membuat proyek anotasi; belum berisi pekerjaan atau jawaban.":
    "Audio files registered on the server, grouped in sets. Material for annotation projects; they hold no work or answers yet.",
  "Berkas audio": "Audio files",
  "Yakin mau menghapus rekaman ini?":
    "Are you sure you want to delete these recordings?",
  "Hapus rekaman": "Delete recordings",
  "Tindakan ini tidak bisa dibatalkan. Semua berkas audio di kumpulan ini terhapus permanen, beserta anotasi, catatan, dan label yang terkait.":
    "This cannot be undone. All audio files in this set are deleted permanently, with their annotations, notes and labels.",
  "Sebaiknya jangan hapus rekaman yang sudah dianotasi.":
    "Better not delete recordings that have been annotated.",
  "Beri nama kumpulan rekaman ini.": "Give this recording set a name.",
  "Jelaskan isi rekaman ini.": "Describe these recordings.",
  "Folder audio": "Audio folder",
  "Path folder tempat berkas audio disimpan di server.":
    "Path of the folder on the server that holds the audio files.",
  Daftarkan: "Register",
  "Pilih berkas rekaman untuk diimpor": "Select a recordings file to import",
  "Folder tempat semua berkas audio disimpan":
    "Folder that holds all the audio files",
  "Path folder audio...": "Audio folder path...",
  "Daftarkan rekaman audio": "Register audio recordings",
  "Impor rekaman audio": "Import audio recordings",
  "Belum ada rekaman audio.": "No audio recordings yet.",
  "Untuk mendaftarkan rekaman, klik tombol":
    "To register recordings, click the button",
  "Catatan dan masalah": "Notes and issues",
  "Masalah terbaru": "Latest issues",
  "Tidak ada masalah": "No issues",
  "Ringkasan rekaman": "Recordings overview",
  "Masalah metadata": "Metadata issues",
  "Berkas hilang": "Missing files",
  "Ekspor metadata berkas": "Export file metadata",
  ekspor: "export",
  "Label yang dipakai di rekaman ini.": "Labels used in these recordings.",
  "Belum ada label pada rekaman ini.": "No labels in these recordings yet.",
  "Informasi rekaman": "Recording information",
  "Yakin mau menghapus berkas ini?":
    "Are you sure you want to delete this file?",
  "Hapus berkas": "Delete file",
  "Tindakan ini tidak bisa dibatalkan. Berkas terhapus permanen dari basis data beserta metadata, anotasi, catatan, dan labelnya.":
    "This cannot be undone. The file is deleted permanently from the database with its metadata, annotations, notes and labels.",
  "Sebaiknya jangan hapus berkas yang sudah dianotasi.":
    "Better not delete files that have been annotated.",
  Tanggal: "Date",
  "Ubah tanggal rekam. Format: YYYY-MM-DD":
    "Change the recording date. Format: YYYY-MM-DD",
  Kosongkan: "Clear",
  "Path lengkap:": "Full path:",
  "Tanpa lokasi": "No location",
  "Lokasi rekam": "Recording location",
  "Lokasi belum diisi.": "No location yet.",
  "Tulis catatan di atas untuk memulai diskusi tentang berkas ini.":
    "Write a note above to start a discussion about this file.",
  "Catatan berkas": "File notes",
  "Cari berkas...": "Search files...",
  "Belum ada label": "No labels yet",
  "Format jam: hh:mm:ss.ddd": "Time format: hh:mm:ss.ddd",
  Jam: "Time",
  Lokasi: "Location",
  Catatan: "Notes",
  Durasi: "Duration",
  "Laju sampel": "Sample rate",
  Kanal: "Channels",
  "Ekspansi waktu": "Time expansion",

  // filters, lists, notes, tags
  hasil: "results",
  "saringan:": "filters:",
  Saring: "Filter",
  Terapkan: "Apply",
  "Tidak ada saringan": "No filters",
  "Saring menurut": "Filter by",
  Operasi: "Operation",
  "Kosong?": "Empty?",
  "Saring berkas menurut durasi (detik).":
    "Filter files by duration (seconds).",
  Lintang: "Latitude",
  Bujur: "Longitude",
  "Punya label": "Has label",
  "Ada masalah": "Has issues",
  Tampilkan: "Show",
  "Tulis catatan": "Write a note",
  "Tulis catatannya, lalu pilih simpan sebagai catatan atau masalah.":
    "Write the note, then save it as a note or an issue.",
  "Tulis catatan di sini...": "Write a note here...",
  "Tandai masalah": "Mark as issue",
  "Simpan catatan": "Save note",
  Selesaikan: "Resolve",
  "Tulis catatan di atas untuk memulai diskusi.":
    "Write a note above to start a discussion.",
  "Tidak ada hasil": "No results",
  "Tampilkan semua": "Show all",
  "Tampilkan lebih sedikit": "Show less",
  "Label tidak ditemukan": "No labels found",
  "Label tidak ditemukan.": "No labels found.",
  "Tampilkan lagi": "Show more",
  "klik di sini": "click here",
  tambah: "add",
  // admin report (0.11)
  "% tidak yakin": "% not sure",
  "(kelas ini kurang dari {m} klaim)": "(this class has fewer than {m} claims)",
  "Alasan Tidak yakin ({n})": "Not sure reasons ({n})",
  Anotator: "Annotator",
  "Belum ada catatan.": "No notes yet.",
  "Belum ada jawaban Tidak yakin.": "No Not sure answers yet.",
  "Belum ada jawaban Tidak.": "No No answers yet.",
  "Catatan anotator ({n})": "Annotator notes ({n})",
  "Catatan dan alasan Tidak yakin": "Notes and Not sure reasons",
  "Detik per klip = dari klip dibuka sampai dijawab (lebih dari 30 menit tidak dihitung).":
    "Seconds per clip = from opening the clip to answering it (more than 30 minutes is left out).",
  "Di atas {p}%: spesies ini dikeluarkan menurut aturan Petry et al. 2026":
    "Above {p}%: this species is dropped under the Petry et al. 2026 rule",
  "Diperbarui {t}, otomatis tiap menit.":
    "Updated {t}, automatically every minute.",
  Jawaban: "Answers",
  "Jawaban dan presisi": "Answers and precision",
  "Klip di proyek ini belum membawa data strata (metode dan skor BirdNET), jadi tabel ini kosong.":
    "Clips in this project carry no strata data yet (method and BirdNET score), so this table is empty.",
  Laporan: "Report",
  "Laporan gagal dimuat.": "The report could not be loaded.",
  "Laporan →": "Report →",
  "Median detik per klip": "Median seconds per clip",
  "Memisahkan BirdNET yang tertukar dengan spesies lain dari BirdNET yang terpicu bunyi bukan burung.":
    "Separates BirdNET confusing one species with another from BirdNET triggered by sounds that are not birds.",
  "Memuat laporan…": "Loading report…",
  "Memuat…": "Loading…",
  "Muat ulang": "Reload",
  Presisi: "Precision",
  "Presisi = Ya ÷ (Ya + Tidak); Tidak yakin tidak dihitung. Tanda ⚠ = Tidak yakin di atas {p}% (aturan Petry et al. 2026).":
    "Precision = Yes ÷ (Yes + No); Not sure is left out. ⚠ = Not sure above {p}% (Petry et al. 2026 rule).",
  "Progres per strata": "Progress per stratum",
  "Sesudah Tidak: apa yang terdengar": "After No: what was heard",
  "Spesies lain yang terdengar": "Other species heard",
  "Spesies · metode": "Species · method",
  "Spesies × metode × kelas skor BirdNET 0,05 (desain Tseng et al. 2025: {m} klip per kelas). Angka = terjawab/jumlah klip.":
    "Species × method × 0.05 BirdNET score class (Tseng et al. 2025 design: {m} clips per class). Numbers = answered/clips.",
  Terjawab: "Answered",
  Total: "Total",
  "Unduh CSV": "Download CSV",
  "belum ada jawaban": "no answers yet",
  "buka klip": "open clip",
  "dari {n} klip yang waktunya terukur": "from {n} clips with a measured time",
  "garis titik-titik = kelas dengan klaim kurang dari {m} (diambil semua)":
    "dotted underline = class with fewer than {m} claims (all taken)",
  "laporan bug ada di sini": "bug reports are here",
  sebagian: "partly done",
  selesai: "done",
  "tanpa strata": "no strata",
  "{a} dari {n} klip terjawab di kelas {k}":
    "{a} of {n} clips answered in class {k}",
  // WCS feedback 9 Dec (0.12): manual next, own answers, scientific names
  "Gagal membuka klip. Coba lagi.": "Could not open the clip. Try again.",
  "Tutup jawabanku": "Close my answers",
  "Jawabanku ({n})": "My answers ({n})",
  Jawabanku: "My answers",
  "Lanjut dengan Berikutnya": "Go on with Next",
  "Jawab klip ini dulu. Kalau ragu, pilih Tidak yakin.":
    "Answer this clip first. If unsure, choose Not sure.",
  ", atau klik jawaban lain untuk mengubahnya.":
    ", or click another answer to change it.",
  "Klik baris untuk membuka lagi klipnya dan memperbaiki jawaban.":
    "Click a row to reopen the clip and correct the answer.",
  "Waktu (WIB)": "Time (WIB)",
  "Label di kotak": "Label in the box",
  Keterangan: "Details",
  "Komposisi jawabanmu": "Your answer mix",
  "Lihat dan perbaiki jawabanku →": "See and correct my answers →",
  "{n} masalah": "{n} issue(s)",
  "{n} catatan": "{n} note(s)",
  "CATATAN DAN MASALAH": "NOTES AND ISSUES",
  "• Kolom catatan ada di bawah klip. Tidak wajib; jawaban Ya / Tidak / Tidak yakin tetap yang utama.":
    "• The notes box is below the clip. It is optional; your Yes / No / Not sure answer is what counts.",
  ': keterangan tambahan tentang suara di klip. Contoh: "ada serangga keras di detik 2", "burungnya bunyi dua kali".':
    ': extra information about the sounds in the clip. For example: "loud insect at second 2", "the bird calls twice".',
  ': ada yang salah dengan klipnya sendiri, misalnya audio tidak bisa diputar, kotak tidak pas dengan suaranya, atau nama spesies yang ditanyakan keliru. Catatan ini diberi label merah "masalah" dan langsung masuk daftar masalah yang dicek admin.':
    ': something is wrong with the clip itself, for example the audio does not play, the box does not fit the sound, or the species asked about is named wrongly. The note gets a red "issue" label and goes straight to the issue list the admin checks.',
  "• Ragu memilih? Simpan catatan saja. Masalah itu untuk hal yang perlu diperbaiki, bukan untuk ragu soal spesiesnya (pakai Tidak yakin).":
    "• Not sure which to pick? Just save a note. Issues are for things that need fixing, not for doubt about the species (use Not sure for that).",
  "Dengar pilihan": "Listen to selection",
  "Seret kotak di spektrogram: hanya waktu dan frekuensi di dalam kotak yang diputar":
    "Drag a box on the spectrogram: only the time and frequencies inside the box are played",
  "Seret kotak di sekitar suara yang ingin didengar.":
    "Drag a box around the sound you want to hear.",
  Jeda: "Pause",
  "Putar pilihan": "Play selection",
  Ulang: "Loop",
  "Hapus pilihan (Esc)": "Remove selection (Esc)",
  "Pakai filter": "Filter used",
  "Jawaban yang diberikan sesudah mendengar pilihan berfilter (Dengar pilihan)":
    "Answers given after listening to a filtered selection (Listen to selection)",
  "Ya {ya} · Tidak {tidak} · Tidak yakin {ragu}":
    "Yes {ya} · No {tidak} · Not sure {ragu}",
  "DENGAR PILIHAN (FILTER)": "LISTEN TO SELECTION (FILTER)",
  "• Kalau ada suara lain yang mengganggu sepanjang klip (misalnya dengung serangga), tekan Dengar pilihan (F) lalu seret kotak di sekitar suara yang diduga burung.":
    "• If another sound gets in the way through the whole clip (an insect drone, for example), press Listen to selection (F) and drag a box around the sound you think is the bird.",
  "• Bagian di luar kotak digelapkan, dan yang diputar hanya waktu dan frekuensi di dalam kotak. Putar ulang dengan P, hapus dengan Esc. Centang Ulang untuk memutar berulang.":
    "• Everything outside the box is darkened, and only the time and frequencies inside it are played. Play again with P, remove it with Esc. Tick Loop to keep it playing.",
  "• Ini hanya alat bantu dengar: kotak pertanyaan tidak berubah. Pemakaiannya ikut tercatat bersama jawaban untuk laporan.":
    "• It is only a listening aid: the question box does not change. Its use is recorded with the answer for the report.",
  "• Filter tidak bisa memisahkan suara yang frekuensinya sama dengan serangga. Kalau tetap ragu, pilih Tidak yakin.":
    "• The filter cannot separate sounds at the same frequency as the insects. If you are still unsure, choose Not sure.",
  "Spektrogram klip latihan": "Spectrogram of the practice clip",
  "Klip latihan gagal dimuat.": "The practice clip could not be loaded.",
  "Memuat klip latihan…": "Loading the practice clip…",
  "Rekaman asli Way Canguk": "Real recording, Way Canguk",
  "dengung serangga": "insect drone",
  "kicau burung": "bird call",
  "contoh: seret seperti ini": "example: drag like this",
  "Putar klip penuh": "Play full clip",
  "Pas! Kotakmu mengurung kicau dan meninggalkan dengung serangga di luar. Dengar: kicaunya jauh lebih jelas.":
    "Spot on! Your box holds the call and leaves the insect drone outside. Listen: the call is much clearer.",
  "Kotakmu masih mengenai dengung serangga, jadi dengungnya ikut terdengar. Seret ulang dengan batas atas di bawah 4,5 kHz.":
    "Your box still touches the insect drone, so you still hear it. Drag again with the top edge below 4.5 kHz.",
  "Kotakmu belum mengenai kicau burung (deretan nada naik di sekitar 2,5–3,5 kHz, detik 1,7–3,8). Tekan Dengar pilihan lalu seret ulang.":
    "Your box misses the bird call (the rising series of notes around 2.5–3.5 kHz, 1.7–3.8 s). Press Listen to selection and drag again.",
  "Kotakmu hanya mengenai sebagian kicau. Buat sedikit lebih tinggi supaya seluruh kicau masuk.":
    "Your box only covers part of the call. Make it a little taller so the whole call fits.",
  "Tekan F untuk menyeret lagi.": "Press F to drag again.",
  Baru: "New",
  "Fitur baru di RIMBA": "New in RIMBA",
  "Saring dengung serangga, lalu dengarkan hanya suara di dalam kotak yang kamu pilih.":
    "Filter out the insect drone and hear only the sound inside the box you choose.",
  "Kadang ada suara lain yang terus terdengar sepanjang klip, misalnya dengung serangga, sehingga kicau burung sulit didengar. Sekarang kamu bisa menyeret kotak di spektrogram: bagian di luar kotak digelapkan, dan yang diputar hanya waktu dan frekuensi di dalam kotak.":
    "Sometimes another sound goes on through the whole clip, an insect drone for example, and the bird is hard to hear. Now you can drag a box on the spectrogram: everything outside it is darkened, and only the time and frequencies inside the box are played.",
  "Lebih jelas": "Clearer",
  "Dengung di frekuensi lain teredam, kicau tetap utuh.":
    "Drones at other frequencies are muted, the call stays whole.",
  "Tidak mengubah soal": "Same question",
  "Kotak pertanyaan tetap sama. Ini hanya alat bantu dengar.":
    "The question box stays the same. It is only a listening aid.",
  Tercatat: "Recorded",
  "Pemakaiannya ikut tercatat bersama jawabanmu.":
    "Its use is recorded with your answer.",
  "Ayo coba dulu dengan klip latihan. Hanya sekitar satu menit, dan tidak ada jawaban yang disimpan.":
    "Let's try it on a practice clip first. It takes about a minute, and no answer is saved.",
  "Dengarkan klip latihan sampai habis":
    "Listen to the practice clip to the end",
  "Tekan Dengar pilihan (F), lalu seret kotak di sekitar deretan kicau":
    "Press Listen to selection (F), then drag a box around the series of calls",
  "Bandingkan: putar pilihan, lalu putar klip penuh":
    "Compare: play the selection, then the full clip",
  "Hapus kotak dengan Esc": "Remove the box with Esc",
  "Pita terang di atas 5 kHz (label merah) adalah dengung serangga yang terdengar sepanjang klip. Kicau burung ada di kotak biru, lebih pelan. Ini rekaman asli dari Way Canguk.":
    "The bright band above 5 kHz (red label) is the insect drone heard through the whole clip. The bird calls are in the blue box, quieter. This is a real recording from Way Canguk.",
  "Kicau ada di sekitar 2,5–3,5 kHz, dengung di atas 5 kHz. Kotak yang baik mengurung kicau tanpa menyentuh dengung. Di ponsel, seret dengan jari.":
    "The calls are around 2.5–3.5 kHz, the drone above 5 kHz. A good box holds the calls without touching the drone. On a phone, drag with your finger.",
  "Dengarkan bedanya. Centang Ulang kalau ingin pilihan diputar berulang.":
    "Hear the difference. Tick Loop to keep the selection playing.",
  "Kalau sudah selesai mendengar, hapus kotak supaya kembali mendengar klip penuh.":
    "When you have finished listening, remove the box to hear the full clip again.",
  "Putar pilihan (P)": "Play selection (P)",
  "Putar klip penuh (Spasi)": "Play full clip (Space)",
  "Dengungnya mengganggu, kan? Lanjut untuk menyaringnya.":
    "The drone gets in the way, right? Continue to filter it out.",
  "Bagus. Kotaknya hilang dan klip kembali utuh.":
    "Good. The box is gone and the clip is whole again.",
  "Kamu siap memakai Dengar pilihan":
    "You are ready to use Listen to selection",
  "Yang perlu diingat:": "Remember:",
  "Langkah {n} dari {total}:": "Step {n} of {total}:",
  "seret kotak": "drag a box",
  "putar atau jeda pilihan": "play or pause the selection",
  "hapus kotak": "remove the box",
  "• Jawab tetap tentang suara di dalam kotak pertanyaan. Kotak Dengar pilihan tidak disimpan.":
    "• Your answer is still about the sound in the question box. The Listen to selection box is not saved.",
  "• Pita frekuensi yang terakhir kamu dengar ikut tercatat bersama jawaban.":
    "• The last frequency band you listened to is recorded with the answer.",
  "• Latihan ini bisa dibuka lagi lewat tombol Fitur baru di atas, dan penjelasannya ada di Petunjuk.":
    "• You can open this practice again with the New feature button at the top; the explanation is also in Instructions.",
  "• Penjelasan ini ada lagi di Petunjuk.":
    "• You can find this again in the Instructions.",
  "Gagal menyimpan, coba lagi.": "Could not save, please try again.",
  "Latihan: tidak ada jawaban yang disimpan": "Practice: no answers are saved",
  "Selesaikan langkah ini dulu": "Finish this step first",
  "Mulai latihan": "Start practice",
  Lanjut: "Continue",
  "Mengerti, mulai bekerja": "Got it, start working",
  "Ulangi latihan": "Practise again",
  "Lihat latihan fitur baru (Dengar pilihan)":
    "See the new feature practice (Listen to selection)",
  Dengar: "Listen",
  Pilih: "Select",
  Bandingkan: "Compare",
  Siap: "Ready",
  "baru saja": "just now",
  "Belum ada akun anotator.": "No annotator accounts yet.",
  nonaktif: "inactive",
  "Belum pernah masuk": "Never logged in",
  "Aktif terakhir": "Last active",
  "Masuk terakhir": "Last login",
  "Akses akun": "Account access",
  "Semua akun anotator, termasuk yang belum menjawab. Aktif terakhir = permintaan terakhir saat masuk (diperbarui paling sering tiap 5 menit); titik hijau = aktif 15 menit terakhir.":
    "All annotator accounts, including those with no answers yet. Last active = last request while logged in (updated at most every 5 minutes); green dot = active in the last 15 minutes.",
  "Atur pemotongan klip": "Set how clips are cut",
  Bantuan: "Help",
  "Belum ada klip": "No clips yet",
  "Belum ada kumpulan rekaman. Daftarkan dulu folder audio di Kelola → Rekaman audio, lalu kembali ke sini.":
    "No recording collections yet. Register an audio folder under Manage → Audio recordings first, then come back here.",
  "Belum ada status untuk klip ini.": "No status for this clip yet.",
  "Berkas terpilih": "Selected files",
  "Buka Rekaman audio →": "Open Audio recordings →",
  "Cari nama kumpulan rekaman…": "Search collection name…",
  "Contoh: berkas 60 detik": "Example: a 60 s file",
  Diklaim: "Claimed",
  "Hapus status": "Remove status",
  "Klip adalah potongan pendek rekaman yang dinilai anotator. Di sini berkas audio dari satu kumpulan rekaman dipotong jadi klip dan dimasukkan ke antrean proyek ini dalam tiga langkah.":
    "Clips are short pieces of recordings that annotators judge. Here the audio files of one recording collection are cut into clips and added to this project's queue in three steps.",
  "Klip yang sudah ada di proyek tidak dimasukkan dua kali. Klip baru langsung masuk antrean anotator.":
    "Clips already in the project are not added twice. New clips go straight into the annotators' queue.",
  "Kumpulan rekaman": "Recording collection",
  "Kumpulan rekaman = folder audio yang sudah didaftarkan di Kelola → Rekaman audio. Klik salah satu.":
    "A recording collection is an audio folder registered under Manage → Audio recordings. Click one.",
  "Lewati langkah ini untuk memakai semua berkas. Saringan dan batas jumlah hanya perlu kalau ingin sebagian.":
    "Skip this step to use every file. Filters and a limit are only needed for a subset.",
  "Mulai dari langkah 1: pilih kumpulan rekaman.":
    "Start with step 1: pick a recording collection.",
  "Panjang klip harus lebih besar dari tumpang tindih.":
    "Clip length must be larger than the overlap.",
  "Pilih berkas (opsional)": "Choose files (optional)",
  "Pilih kumpulan rekaman": "Pick a recording collection",
  "Pintasan keyboard": "Keyboard shortcuts",
  "Satu berkas = satu klip utuh.": "One file = one whole clip.",
  "Tambahkan {n} klip ke proyek": "Add {n} clips to the project",
  "Tampilkan daftar pintasan ini.": "Show this list of shortcuts.",
  "Tandai klip selesai": "Mark clip done",
  "Tandai perlu ditinjau": "Mark as needing review",
  "Tandai terverifikasi": "Mark as verified",
  Terverifikasi: "Verified",
  "Tidak ada yang cocok.": "Nothing matches.",
  "Tinjau ulang": "Review",
  Verifikasi: "Verify",
  "klip akan ditambahkan": "clips will be added",
  "sisa {n}": "{n} left",
  "{done}/{total} selesai": "{done}/{total} done",
  "{n} berkas audio": "{n} audio files",
  "{n} klip ditambahkan ke proyek": "{n} clips added to the project",
  "→ {n} klip @ {len} detik": "→ {n} clips of {len} s",
  Sumber: "Source",
  // RIMBA 0.15: Kelola -> Akun, Label page, Overview
  "Nama pengguna atau email itu sudah dipakai akun lain.":
    "That username or email is already used by another account.",
  "Email itu sudah dipakai akun lain.":
    "That email is already used by another account.",
  "Isian belum benar. Periksa lagi.":
    "Some fields are not right yet. Please check them.",
  "Gagal menyimpan. Coba lagi.": "Could not save. Please try again.",
  Akun: "Accounts",
  "Buat akun untuk anotator, atur ulang kata sandi, atau nonaktifkan akun yang tidak dipakai lagi. Akun tidak dihapus supaya jawabannya tetap tercatat atas namanya.":
    "Create annotator accounts, reset passwords, or switch off accounts no longer in use. Accounts are never deleted, so their answers stay under their name.",
  anotator: "annotators",
  "aktif 15 menit terakhir": "active in the last 15 minutes",
  "Buat akun": "Create account",
  Anda: "You",
  "Ganti nama": "Rename",
  "Atur ulang sandi": "Reset password",
  Nonaktifkan: "Switch off",
  "Aktifkan lagi": "Switch on again",
  "Acak lagi": "New random",
  Alamat: "Address",
  "Salin sekarang dan kirim lewat jalur pribadi. Kata sandi ini tidak bisa dilihat lagi setelah jendela ditutup; kalau lupa, atur ulang saja.":
    "Copy it now and send it privately. The password cannot be shown again once this window closes; if it is forgotten, just reset it.",
  Tersalin: "Copied",
  "Salin info masuk": "Copy sign-in details",
  "Akun siap": "Account ready",
  "Buat akun anotator": "Create annotator account",
  "Akun {u} sudah dibuat.": "Account {u} has been created.",
  "Nama tampilan": "Display name",
  "Nama orangnya, tampil di Laporan. Contoh: Laji Utoyo.":
    "The person's name, shown in the Report. Example: Laji Utoyo.",
  "Huruf kecil, angka, titik, - atau _ saja, tanpa spasi.":
    "Lowercase letters, digits, dot, - or _ only, no spaces.",
  "Dipakai untuk masuk. Huruf kecil tanpa spasi.":
    "Used to sign in. Lowercase, no spaces.",
  "Email (opsional)": "Email (optional)",
  "Hanya penanda; RIMBA tidak mengirim email. Masuk ke situs tetap lewat Cloudflare Access.":
    "Only a marker; RIMBA sends no email. Reaching the site still goes through Cloudflare Access.",
  "Dibuat acak dan mudah dibaca. Boleh diganti, minimal 8 karakter. Anotator bisa menggantinya sendiri di Profil.":
    "Random and easy to read. You may change it, at least 8 characters. Annotators can change it themselves in Profile.",
  "Menyimpan…": "Saving…",
  "Nama disimpan.": "Name saved.",
  "Ganti nama tampilan": "Change display name",
  "Nama pengguna @{u} tidak berubah.": "The username @{u} stays the same.",
  "Atur ulang kata sandi": "Reset password",
  "Kata sandi {u} sudah diganti.": "{u}'s password has been changed.",
  "Untuk {name} (@{u}) yang lupa kata sandinya. Kata sandi lama langsung tidak berlaku.":
    "For {name} (@{u}) who forgot their password. The old password stops working at once.",
  "Akun dinonaktifkan.": "Account switched off.",
  "Akun diaktifkan lagi.": "Account switched on again.",
  "Nonaktifkan {name}?": "Switch off {name}?",
  "Aktifkan lagi {name}?": "Switch {name} on again?",
  "@{u} langsung tidak bisa masuk dan memakai RIMBA. Jawaban yang sudah diberikan tetap tersimpan atas namanya. Bisa diaktifkan lagi kapan saja.":
    "@{u} can no longer sign in or use RIMBA, starting now. Answers already given stay under their name. You can switch the account on again at any time.",
  "@{u} bisa masuk lagi dengan kata sandi yang lama.":
    "@{u} can sign in again with the old password.",
  "Label {v} ditambahkan.": "Label {v} added.",
  "Label adalah nama yang menempel pada jawaban. Yang perlu Anda atur hanya label spesies; label jawaban, spesies benar, dan alasan dibuat otomatis dari jawaban anotator.":
    "Labels are the names attached to answers. Only species labels need your attention; answer, true species and reason labels are created automatically from the annotators’ answers.",
  "Cari label di proyek ini…": "Search labels in this project…",
  "Label {v} dilepas dari proyek.": "Label {v} removed from the project.",
  otomatis: "automatic",
  "Belum ada. Tambahkan lewat panel Tambah label.":
    "None yet. Add one with the Add label panel.",
  "belum dipakai": "not used yet",
  "{n} kotak": "{n} boxes",
  "1 kotak": "1 box",
  "1 klip": "1 clip",
  "{n} klip": "{n} clips",
  "Dipakai di jawaban tapi belum ada di daftar label proyek. Klik untuk menambahkannya.":
    "Used in answers but not in the project's label list. Click to add it.",
  "+ ke proyek": "+ to project",
  Lepas: "Remove",
  "Lepas dari proyek. Jawaban yang sudah memakai label ini tidak terhapus.":
    "Remove from the project. Answers that already use this label are kept.",
  "Lepas dari proyek": "Remove from project",
  Spesies: "Species",
  "Jenis lain": "Other kind",
  "Nama jenis": "Kind name",
  "contoh: kualitas": "e.g. quality",
  "Nama spesies": "Species name",
  "Nama label": "Label name",
  "Ketik nama Inggris atau Latin…": "Type the English or Latin name…",
  "Ketik nama label…": "Type the label name…",
  "Saran diambil dari daftar burung Way Canguk (nama eBird). Nama Latin otomatis disimpan sebagai nama Inggrisnya.":
    "Suggestions come from the Way Canguk bird list (eBird names). A Latin name is saved as its English name.",
  "sudah ada": "already added",
  Tambah: "Add",
  "Tetap buat label baru": "Create a new label anyway",
  "Buat label baru": "Create new label",
  "Kelola label →": "Manage labels →",
  "{n} jawaban": "{n} answers",
  "+{n} lainnya": "+{n} more",
  "Masalah dari anotator": "Issues from annotators",
  "Tidak ada masalah terbuka. Catatan bertanda masalah dari anotator akan muncul di sini.":
    "No open issues. Notes that annotators flag as an issue appear here.",
  "Catatan kotak": "Box note",
  "Masalah ditandai selesai.": "Issue marked as resolved.",
  "Spesies yang ditanyakan. Juga muncul sebagai pilihan cepat saat anotator menjawab Tidak dan memilih spesies yang sebenarnya terdengar.":
    "The species asked about. Also offered as quick picks when an annotator answers No and chooses the species actually heard.",
  "Diisi otomatis dari tombol Ya / Tidak / Tidak yakin.":
    "Filled in automatically from the Yes / No / Not sure buttons.",
  "Diisi otomatis: spesies yang menurut anotator sebenarnya terdengar.":
    "Filled in automatically: the species the annotator says was actually heard.",
  "Diisi otomatis: alasan anotator memilih Tidak yakin.":
    "Filled in automatically: why the annotator chose Not sure.",
  "3. Akun": "3. Accounts",
  "Buat akun anotator, atur ulang kata sandi, nonaktifkan akun.":
    "Create annotator accounts, reset passwords, switch accounts off.",
  "Kata sandi minimal 8 karakter.": "The password needs at least 8 characters.",
  "Kata sandi tidak boleh sama dengan nama pengguna.":
    "The password cannot be the same as the username.",
  // RIMBA 0.15: test accounts, closable feature introductions
  "Latihan bisa dibuka lagi lewat tombol Fitur baru di atas.":
    "You can open the practice again with the New feature button at the top.",
  "Tutup. Bisa dibuka lagi lewat tombol Fitur baru di atas.":
    "Close. You can open it again with the New feature button at the top.",
  Tutup: "Close",
  "Buka lagi latihan fitur terbaru": "Open the newest feature practice again",
  "Fitur baru": "New feature",
  "belum dicoba": "not tried yet",
  "Akun uji": "Test account",
  "akun uji": "test accounts",
  "Jawaban, catatan, dan klip yang kamu pegang tidak terlihat anotator lain dan tidak masuk Laporan. Klip diambil dari ujung antrean; kalau anotator lain kemudian mendapat klip itu, jawabanmu di klip itu dihapus.":
    "Your answers, notes and the clips you hold are hidden from the other annotators and left out of the Report. Clips come from the end of the queue; if another annotator later gets one of them, your answer on it is removed.",
  "Jadikan akun biasa": "Make it a normal account",
  "Jadikan akun uji": "Make it a test account",
  "Untuk mencoba RIMBA sebagai anotator. Tidak terlihat anotator lain, jawabannya tidak masuk Laporan maupun saran tim, dan mengambil klip dari ujung antrean. Kalau anotator lain kemudian mendapat klip itu, jawaban akun uji di klip itu dihapus.":
    "For trying RIMBA as an annotator. Hidden from the other annotators, its answers stay out of the Report and the team suggestions, and it takes clips from the end of the queue. If another annotator later gets one of those clips, the test answer on it is removed.",
  "Sekarang akun biasa.": "Now a normal account.",
  "Sekarang akun uji.": "Now a test account.",
  "Jadikan {name} akun biasa?": "Make {name} a normal account?",
  "Jadikan {name} akun uji?": "Make {name} a test account?",
  "@{u} jadi anotator biasa: terlihat anotator lain dan jawabannya masuk Laporan.":
    "@{u} becomes a normal annotator: visible to the other annotators, with answers in the Report.",
  "Hanya bisa diubah selama akun ini belum punya jawaban.":
    "Can only be changed while this account has no answers.",
  "Akun ini sudah punya jawaban, jadi tanda akun uji tidak bisa diubah.":
    "This account already has answers, so its test-account mark cannot be changed.",
  "Akun admin tidak bisa jadi akun uji.":
    "An admin account cannot be a test account.",
  "Akun tidak ditemukan.": "Account not found.",
  "kurang dari {n} pasang: selangnya masih lebar":
    "fewer than {n} pairs: the interval is still wide",
  Sepakat: "Agree",
  "Cohen's κ (95% CI)": "Cohen's κ (95% CI)",
  "Fleiss' κ": "Fleiss' κ",
  Pasang: "Pairs",
  "Proyek ini tidak punya klip ulangan.": "This project has no repeated clips.",
  "{n} dari {total} klip ulangan sudah dijawab dua kali (klip asli dan ulangannya, oleh dua anotator berbeda).":
    "{n} of {total} repeated clips have been answered twice (the original and its repeat, by two different annotators).",
  Pengodean: "Coding",
  "3 jawaban (Ya / Tidak / Tidak yakin)": "3 answers (Yes / No / Not sure)",
  "Biner seperti analisis utama (Ya / bukan Ya)":
    "Binary as in the main analysis (Yes / not Yes)",
  "Pasangan anotator (3 jawaban)": "Annotator pair (3 answers)",
  "Metode (biner)": "Method (binary)",
  "Jawaban klip asli yang dipakai di semua angka lain; ulangan hanya untuk kesepakatan dan tidak diadjudikasi. Fleiss' κ dipakai sebagai pembanding karena pasangan penjawab berganti di antara anotator (Cohen's κ mengandaikan dua penilai tetap). CI: bootstrap 2.000 kali.":
    "The original clip's answer is the one used in every other number; repeats only measure agreement and are not adjudicated. Fleiss' κ is shown as a check because the pair of annotators changes from clip to clip (Cohen's κ assumes two fixed raters). CI: 2,000 bootstrap resamples.",
  "Jawaban klip asli (baris) × ulangan (kolom)":
    "Original answer (rows) × repeat (columns)",
  "Unduh grafik {title} sebagai {kind}": "Download chart {title} as {kind}",
  "dikeluarkan: Tidak yakin {p} > {lim}": "excluded: Not sure {p} > {lim}",
  "peluang benar menurut skor BirdNET": "probability correct by BirdNET score",
  "Klip {m} yang dijawab Ya: apakah {o} juga mengklaim?":
    "{m} clips answered Yes: did {o} claim them too?",
  "{o} ada klaim": "{o} has a claim",
  "{o} ≥ ambangnya": "{o} ≥ its threshold",
  "ambang {o} belum bisa dihitung": "{o} threshold cannot be computed yet",
  "ambang {o}: skor ≥ {s}": "{o} threshold: score ≥ {s}",
  "Skor metode lain di jendela yang sama belum diimpor ke proyek ini.":
    "The other method's score in the same window has not been imported into this project.",
  "Suara yang dilewatkan metode lain": "Sounds the other method missed",
  'Klip sampel musim (2a) yang dijawab Ya, dengan skor BirdNET metode lain di jendela 3 detik yang sama. "Ada klaim" = skor metode lain ≥ 0,10 (skor terendah yang disimpan); "≥ ambangnya" = lolos ambang metode lain pada target di atas (kosong bila metode lain dikeluarkan aturan 15%). Klip beam Ya tanpa klaim mono = suara yang dilewatkan mono. Eksploratif: recall utama tetap dari tahap 1.':
    'Season-sample (2a) clips answered Yes, with the other method\'s BirdNET score in the same 3 s window. "Has a claim" = other method\'s score ≥ 0.10 (the lowest score stored); "≥ its threshold" = passes the other method\'s threshold at the target above (empty when the 15% rule excludes the other method). Beam Yes clips without a mono claim = sounds mono missed. Exploratory: recall itself comes from stage 1.',
  "Kesepakatan antar-anotator": "Inter-annotator agreement",
  "5% klip dijawab dua kali oleh anotator yang berbeda, tanpa melihat jawaban pertama (keputusan 19 Des 2026).":
    "5% of the clips are answered twice by different annotators, without seeing the first answer (decided 19 Dec 2026).",
  "Ukuran kolam klaim belum diimpor ke proyek ini.":
    "The claim pool sizes have not been imported into this project.",
  "Perkiraan seluruh musim (klaim 2a)": "Whole-season estimates (2a claims)",
  Metode: "Method",
  Klaim: "Claims",
  "Presisi musim (95% CI)": "Season precision (95% CI)",
  "N_TP (95% CI)": "N_TP (95% CI)",
  "N_TP ≥ ambang": "N_TP ≥ threshold",
  "bagian klaim musim yang kelas skornya sudah terjawab":
    "share of the season's claims whose score class has answers",
  "ambang belum bisa dihitung": "threshold cannot be computed yet",
  "ambang: skor ≥ {s}": "threshold: score ≥ {s}",
  "Rasio recall beam ÷ mono (N_TP beam ÷ N_TP mono)":
    "Recall ratio beam ÷ mono (N_TP beam ÷ N_TP mono)",
  "Semua skor ≥ 0,10": "All scores ≥ 0.10",
  "Di ambang masing-masing": "At each method's threshold",
  "Rasio > 1: beam menemukan lebih banyak suara benar daripada mono. Hanya kelas skor yang sudah terjawab yang dihitung; angka bergerak selama anotasi.":
    "Ratio > 1: beam finds more true sounds than mono. Only score classes with answers count; the numbers move during annotation.",
  "Seluruh musim: presisi, true positive, dan rasio recall":
    "Whole season: precision, true positives and recall ratio",
  "Tiap kelas skor diberi bobot sebanyak klaim BirdNET di kelas itu sepanjang musim (2a), sehingga presisi sampel menjadi presisi semua klaim, dan jumlah true positive (N_TP) bisa dibandingkan antarmetode (Tseng et al. 2025). Ikut tombol Tidak yakin dan target di atas; spesies × metode yang dikeluarkan aturan 15% tidak punya kolom ≥ ambang.":
    "Each score class is weighted by the BirdNET claims it holds over the season (2a), turning sample precision into the precision of all claims and giving the number of true positives (N_TP) to compare between methods (Tseng et al. 2025). Follows the Not sure switch and the target above; a species × method excluded by the 15% rule has no ≥ threshold column.",
};

export default EN;

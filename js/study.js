// ============================================================================
// js/study.js — قسم «دراستي» 📚
// مكتبة مناهج الثانوية، دروس تفاعلية بنماذج ثلاثية الأبعاد (Canvas)،
// حلول تمارين خطوة بخطوة، تدريب بتصحيح فوري، امتحان مؤقّت، مراجعة أخطاء،
// مؤقّت مذاكرة وتقدّم محفوظ لكل مستخدم (localStorage).
// المحتوى هنا أصلي تجريبي، ويمكن تعديله/إضافة دروس وأسئلة من مصفوفتي
// SUBJECTS و QUESTIONS أسفل هذا الملف. الملفات والوسائط تُرفع إلى
// Cloudinary عبر window.CLCloud ويُحفظ رابطها فقط، لا تُخزَّن في Supabase.
// ============================================================================
(function () {
  "use strict";
  if (window.__STUDY_PRO_LOADED__) return;
  window.__STUDY_PRO_LOADED__ = true;

  /* ===================== المحتوى (قابل للتعديل) ===================== */
  // كل درس: { id, title, body:[فقرات], model:"axes|cube|pyramid|cone|sphere|molecule|pendulum",
  //            example:{q, steps:[...], answer} } — بدون body يظهر «قريباً».
  const SUBJECTS = [
    { id: "math", name: "الرياضيات", icon: "📐", lessons: [
      { id: "m1", title: "المحاور الإحداثية في الفضاء", model: "axes",
        body: ["في الفضاء نستخدم ثلاثة محاور متعامدة: س (x) و ص (y) و ع (z)، تتقاطع في نقطة الأصل. كل نقطة تُحدَّد بثلاثة إحداثيات (x, y, z).",
               "اسحب النموذج بيدك لتدويره ولاحظ كيف تتغيّر رؤية المحاور، تماماً كما تدور حول مجسّم حقيقي."],
        example: { q: "ما بُعد النقطة (2, 3, 6) عن نقطة الأصل؟",
          steps: ["نستخدم قانون المسافة في الفضاء: d = √(x² + y² + z²)", "نعوّض: d = √(4 + 9 + 36) = √49", "إذن d = 7 وحدات"], answer: "7 وحدات" } },
      { id: "m2", title: "حجم المكعب والهرم", model: "cube",
        body: ["حجم المكعب = طول الضلع³، ومساحة سطحه = 6 × مربع الضلع.",
               "حجم الهرم = ثلث مساحة القاعدة × الارتفاع. جرّب تدوير المجسّمات في النموذج وعدّ الأوجه والرؤوس بنفسك."],
        example: { q: "هرم قاعدته مربع ضلعه 6 سم وارتفاعه 4 سم، ما حجمه؟",
          steps: ["مساحة القاعدة = 6 × 6 = 36 سم²", "الحجم = (1/3) × 36 × 4", "الحجم = 48 سم³"], answer: "48 سم³" } },
      { id: "m3", title: "المخروط والكرة", model: "cone",
        body: ["حجم المخروط = (1/3) π نق² ع، وحجم الكرة = (4/3) π نق³.",
               "لاحظ في النموذج أن المخروط قاعدة دائرية وقمة واحدة، بينما الكرة سطح منحنى بالكامل."],
        example: { q: "كرة نصف قطرها 3 سم، ما حجمها بدلالة π؟",
          steps: ["الحجم = (4/3) π نق³", "نعوّض نق=3: (4/3) π × 27", "الحجم = 36π سم³"], answer: "36π سم³" } },
      { id: "m4", title: "النهايات والاتصال" },
      { id: "m5", title: "المشتقة وتطبيقاتها" }
    ]},
    { id: "physics", name: "الفيزياء", icon: "⚛️", lessons: [
      { id: "p1", title: "البندول البسيط والحركة التوافقية", model: "pendulum",
        body: ["زمن ذبذبة البندول يعتمد على طول الخيط وتسارع الجاذبية فقط: T = 2π √(L/g)، ولا يعتمد على كتلة الثقل.",
               "شاهد النموذج المتحرك واسحبه لتغيير زاوية الرؤية."],
        example: { q: "بندول طوله 1 متر، ما زمنه الدوري؟ (g=10)",
          steps: ["T = 2π √(L/g) = 2π √(1/10)", "√0.1 ≈ 0.316", "T ≈ 2 × 3.14 × 0.316 ≈ 1.99 ثانية"], answer: "≈ 2 ثانية" } },
      { id: "p2", title: "قوانين نيوتن للحركة",
        body: ["القانون الأول: الجسم الساكن يبقى ساكناً ما لم تؤثر قوة محصلة. الثاني: القوة = الكتلة × التسارع. الثالث: لكل فعل رد فعل مساوٍ ومعاكس."],
        example: { q: "جسم كتلته 5 كغ تؤثر عليه قوة 20 نيوتن، ما تسارعه؟",
          steps: ["a = F / m", "a = 20 / 5", "a = 4 م/ث²"], answer: "4 م/ث²" } },
      { id: "p3", title: "الموجات والصوت" },
      { id: "p4", title: "الكهرباء والمغناطيسية" }
    ]},
    { id: "chemistry", name: "الكيمياء", icon: "🧪", lessons: [
      { id: "c1", title: "الذرة والجزيئات", model: "molecule",
        body: ["الذرة نواة موجبة حولها إلكترونات. الجزيء مجموعة ذرات مرتبطة بروابط كيميائية، مثل جزيء الماء H₂O: ذرة أكسجين وذرتا هيدروجين.",
               "دوّر نموذج الجزيء ولاحظ توزيع الذرات في الفضاء."],
        example: { q: "كم مولاً في 36 غراماً من الماء؟ (الكتلة المولية 18)",
          steps: ["عدد المولات = الكتلة ÷ الكتلة المولية", "36 ÷ 18 = 2", "إذن 2 مول"], answer: "2 مول" } },
      { id: "c2", title: "الجدول الدوري والروابط",
        body: ["تتدرج خواص العناصر دورياً مع العدد الذري. الرابطة الأيونية انتقال إلكترونات، والتساهمية مشاركة فيها."],
        example: { q: "ما نوع الرابطة في كلوريد الصوديوم NaCl؟",
          steps: ["الصوديوم فلز يفقد إلكتروناً", "الكلور لا فلز يكتسبه", "انتقال إلكترون = رابطة أيونية"], answer: "أيونية" } },
      { id: "c3", title: "الأحماض والقواعد" },
      { id: "c4", title: "الكيمياء العضوية" }
    ]},
    { id: "biology", name: "الأحياء", icon: "🧬", lessons: [
      { id: "b1", title: "الخلية ووظائفها",
        body: ["الخلية وحدة بناء الكائن الحي. النواة مركز التحكم، والميتوكوندريا محطة إنتاج الطاقة، والغشاء الخلوي ينظّم الدخول والخروج."],
        example: { q: "أين تُنتج معظم طاقة الخلية؟",
          steps: ["التنفس الخلوي يحدث أساساً في الميتوكوندريا", "فيه يتحول الغذاء إلى ATP"], answer: "الميتوكوندريا" } },
      { id: "b2", title: "الوراثة والحمض النووي",
        body: ["يحمل DNA التعليمات الوراثية على شكل جينات. تتضاعف الخلية بانقسام متساوٍ، وتنتج الأمشاج بانقسام منصف."] },
      { id: "b3", title: "أجهزة جسم الإنسان" }
    ]},
    { id: "arabic", name: "اللغة العربية", icon: "📜", lessons: [
      { id: "a1", title: "الفاعل والمفعول به",
        body: ["الفاعل اسم مرفوع دلّ على من قام بالفعل، والمفعول به اسم منصوب وقع عليه الفعل. مثال: كتبَ الطالبُ الدرسَ."],
        example: { q: "أعرب: قرأَ محمدٌ الكتابَ",
          steps: ["قرأَ: فعل ماضٍ مبني على الفتح", "محمدٌ: فاعل مرفوع بالضمة", "الكتابَ: مفعول به منصوب بالفتحة"], answer: "فاعل ومفعول به كما في الخطوات" } },
      { id: "a2", title: "المبتدأ والخبر",
        body: ["الجملة الاسمية تبدأ بمبتدأ مرفوع ويُخبر عنه بخبر مرفوع، مثل: العلمُ نافعٌ."] },
      { id: "a3", title: "البلاغة: التشبيه والاستعارة" }
    ]},
    { id: "english", name: "اللغة الإنجليزية", icon: "🔤", lessons: [
      { id: "e1", title: "Present Simple vs Continuous",
        body: ["Present simple للحقائق والعادات: He plays daily. Present continuous لما يحدث الآن: He is playing now."],
        example: { q: "Choose: She ___ to school every day. (go / goes)",
          steps: ["الفاعل She مفرد غائب", "نضيف s للفعل في المضارع البسيط"], answer: "goes" } },
      { id: "e2", title: "Past Tenses",
        body: ["Past simple لحدث انتهى بوقت محدد: I visited Cairo in 2020. Present perfect لحدث له أثر حاضر: I have visited Cairo."] },
      { id: "e3", title: "Passive Voice" }
    ]},
    { id: "quran", name: "القرآن والإسلامية", icon: "🕌", lessons: [
      { id: "q1", title: "أحكام التجويد: النون الساكنة والتنوين",
        body: ["للنون الساكنة والتنوين أربعة أحكام: الإظهار عند حروف الحلق، والإدغام عند حروف (يرملون)، والإقلاب عند الباء، والإخفاء عند بقية الحروف."],
        example: { q: "ما حكم النون في «مِن بَعدِ»؟",
          steps: ["جاء بعد النون الساكنة حرف الباء", "حكم النون عند الباء هو الإقلاب", "تُقلب النون ميماً مخفاة بغنة"], answer: "إقلاب" } },
      { id: "q2", title: "السيرة النبوية: دروس وعبر",
        body: ["في سيرة النبي ﷺ دروس في الصبر والثبات وحسن الخلق والتخطيط، نستلهمها في حياتنا ودراستنا."] },
      { id: "q3", title: "الفقه: أحكام الصلاة والصيام" },
      { id: "q4", title: "التفسير: سورة الكهف" }
    ]}
  ];

  // أسئلة أصلية للتدريب والامتحان: {s:المادة, q, options, answer:رقم, why}
  const QUESTIONS = [
    { s:"math", q:"إذا كان س + 5 = 12 فإن س =", options:["5","7","17","60"], answer:1, why:"نطرح 5 من الطرفين: س = 12 − 5 = 7" },
    { s:"math", q:"مشتقة الدالة س³ هي:", options:["س²","3س²","3س","س³/3"], answer:1, why:"مشتقة سⁿ هي ن·سⁿ⁻¹، فتكون 3س²" },
    { s:"math", q:"حجم مكعب طول ضلعه 4 سم =", options:["16 سم³","48 سم³","64 سم³","12 سم³"], answer:2, why:"الحجم = الضلع³ = 4³ = 64" },
    { s:"math", q:"قيمة لوغاريتم 100 للأساس 10 =", options:["1","2","10","100"], answer:1, why:"لأن 10² = 100" },
    { s:"physics", q:"وحدة قياس القوة في النظام الدولي:", options:["جول","واط","نيوتن","باسكال"], answer:2, why:"القوة تُقاس بالنيوتن" },
    { s:"physics", q:"جسم يتحرك بسرعة ثابتة، تسارعه:", options:["موجب","سالب","صفر","يتزايد"], answer:2, why:"التسارع هو تغيّر السرعة، والسرعة ثابتة فهو صفر" },
    { s:"physics", q:"طاقة الحركة لجسم كتلته 2 كغ وسرعته 3 م/ث =", options:["3 جول","6 جول","9 جول","18 جول"], answer:2, why:"½ × 2 × 3² = 9 جول" },
    { s:"physics", q:"زمن ذبذبة البندول يعتمد على:", options:["الكتلة","طول الخيط","لون الثقل","سعة الاهتزاز الصغيرة"], answer:1, why:"T = 2π√(L/g) يعتمد على الطول والجاذبية" },
    { s:"chemistry", q:"الرمز الكيميائي لعنصر الصوديوم:", options:["So","Na","Sd","N"], answer:1, why:"رمز الصوديوم Na من اسمه اللاتيني" },
    { s:"chemistry", q:"عدد مولات 44 غراماً من CO₂ (كتلته المولية 44) =", options:["0.5","1","2","44"], answer:1, why:"44 ÷ 44 = 1 مول" },
    { s:"chemistry", q:"المحلول الحمضي قيمة pH له:", options:["أكبر من 7","تساوي 7","أقل من 7","تساوي 14"], answer:2, why:"الأحماض pH أقل من 7" },
    { s:"chemistry", q:"الرابطة في جزيء الماء H₂O:", options:["أيونية","تساهمية","فلزية","هيدروجينية فقط"], answer:1, why:"مشاركة إلكترونات بين الأكسجين والهيدروجين" },
    { s:"biology", q:"عضية إنتاج الطاقة في الخلية:", options:["النواة","الميتوكوندريا","الريبوسوم","جهاز غولجي"], answer:1, why:"الميتوكوندريا تنتج ATP بالتنفس الخلوي" },
    { s:"biology", q:"عدد الكروموسومات في خلية الإنسان الجسمية:", options:["23","44","46","48"], answer:2, why:"23 زوجاً = 46 كروموسوماً" },
    { s:"biology", q:"الهرمون المنظّم لسكر الدم:", options:["الأدرينالين","الإنسولين","الثيروكسين","النمو"], answer:1, why:"الإنسولين من البنكرياس يخفض سكر الدم" },
    { s:"biology", q:"البناء الضوئي يحدث في:", options:["الميتوكوندريا","البلاستيدات الخضراء","النواة","الفجوة"], answer:1, why:"فيها صبغة الكلوروفيل" },
    { s:"arabic", q:"في جملة «نجحَ المجتهدُ» كلمة المجتهد:", options:["مفعول به","فاعل","مبتدأ","خبر"], answer:1, why:"دلّت على من قام بالفعل فهي فاعل مرفوع" },
    { s:"arabic", q:"جمع كلمة «كتاب» جمع تكسير:", options:["كتابات","كتب","كاتبون","مكتبات"], answer:1, why:"كُتُب جمع تكسير" },
    { s:"arabic", q:"«العلمُ نورٌ» نوع الجملة:", options:["فعلية","اسمية","شرطية","استفهامية"], answer:1, why:"بدأت باسم فهي اسمية: مبتدأ وخبر" },
    { s:"arabic", q:"ضد كلمة «الكرم»:", options:["الجود","البخل","العطاء","السخاء"], answer:1, why:"البخل عكس الكرم" },
    { s:"english", q:"She ___ English very well.", options:["speak","speaks","speaking","spoken"], answer:1, why:"مع She نضيف s للفعل" },
    { s:"english", q:"I have lived here ___ 2020.", options:["for","since","from","at"], answer:1, why:"since مع نقطة بداية زمنية" },
    { s:"english", q:"The book ___ by the student yesterday.", options:["read","was read","reads","reading"], answer:1, why:"مبني للمجهول في الماضي: was + التصريف الثالث" },
    { s:"english", q:"If it rains, we ___ at home.", options:["stay","would stay","will stay","stayed"], answer:2, why:"شرط حقيقي: If + مضارع، will + فعل" },
    { s:"quran", q:"حكم النون الساكنة إذا جاء بعدها حرف الباء:", options:["إظهار","إدغام","إقلاب","إخفاء"], answer:2, why:"عند الباء يكون الحكم إقلاباً" },
    { s:"quran", q:"عدد أركان الإسلام:", options:["ثلاثة","أربعة","خمسة","ستة"], answer:2, why:"الشهادتان والصلاة والزكاة والصوم والحج" },
    { s:"quran", q:"أول سورة نزلت من القرآن:", options:["الفاتحة","العلق","المدثر","البقرة"], answer:1, why:"أول ما نزل: اقرأ باسم ربك من سورة العلق" },
    { s:"quran", q:"حروف الإظهار الحلقي:", options:["يرملون","ء هـ ع ح غ خ","ب","ت ث د"], answer:1, why:"حروف الحلق الستة" }
  ];

  /* ===================== الأنماط (بنفس هوية الموقع) ===================== */
  if (!document.getElementById("study-pro-styles")) {
    const style = document.createElement("style");
    style.id = "study-pro-styles";
    style.textContent = `
      .st-wrap{display:flex;flex-direction:column;gap:12px;width:100%;min-width:0}
      .st-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
      .st-head h2{font-size:19px;font-weight:800;margin:0;color:var(--color-text)}
      .st-hero{background:var(--color-brand-gradient);color:#fff;padding:16px;border-radius:18px;box-shadow:var(--shadow-md)}
      .st-hero h3{margin:0 0 4px;font-size:17px;font-weight:800}
      .st-hero p{margin:0;font-size:12px;opacity:.92;line-height:1.6}
      .st-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
      .st-stat{background:var(--color-surface);border:1px solid var(--color-border);border-radius:14px;padding:10px;text-align:center;box-shadow:var(--shadow-sm)}
      .st-stat b{display:block;font-size:18px;color:var(--color-brand-primary)}
      .st-stat span{font-size:11px;color:var(--color-text-muted)}
      .st-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
      .st-action{background:var(--color-surface);border:1px solid var(--color-border);border-radius:16px;padding:14px;cursor:pointer;text-align:right;font-family:inherit;box-shadow:var(--shadow-sm);color:var(--color-text)}
      .st-action .ic{font-size:24px;display:block;margin-bottom:4px}
      .st-action b{font-size:14px;display:block}
      .st-action span{font-size:11px;color:var(--color-text-muted)}
      .st-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .st-subject{background:var(--color-surface);border:1px solid var(--color-border);border-radius:16px;padding:16px;cursor:pointer;text-align:center;font-family:inherit;box-shadow:var(--shadow-sm);color:var(--color-text)}
      .st-subject .ic{font-size:34px;display:block}
      .st-subject b{font-size:15px}
      .st-subject span{display:block;font-size:11px;color:var(--color-text-muted)}
      .st-list{display:flex;flex-direction:column;gap:10px}
      .st-item{background:var(--color-surface);border:1px solid var(--color-border);border-radius:14px;padding:14px;cursor:pointer;font-family:inherit;text-align:right;width:100%;color:var(--color-text);box-shadow:var(--shadow-sm)}
      .st-item b{font-size:14px}
      .st-item span{display:block;font-size:11px;color:var(--color-text-muted);margin-top:2px}
      .st-panel{background:var(--color-surface);border:1px solid var(--color-border);border-radius:16px;padding:16px;box-shadow:var(--shadow-sm)}
      .st-panel h3{margin:0 0 8px;font-size:16px}
      .st-panel p{font-size:14px;line-height:1.9;margin:0 0 8px;color:var(--color-text)}
      .st-canvas{width:100%;height:260px;display:block;background:var(--color-surface-muted);border:1px dashed var(--color-border);border-radius:14px;touch-action:none;cursor:grab}
      .st-hint{font-size:11px;color:var(--color-text-muted);text-align:center;margin-top:6px}
      .st-example{background:var(--color-surface-muted);border:1px solid var(--color-border);border-radius:14px;padding:14px}
      .st-example ol{margin:8px 18px;padding:0;font-size:13px;line-height:1.9}
      .st-q{font-size:16px;font-weight:800;line-height:1.8;margin-bottom:12px}
      .st-opt{display:block;width:100%;text-align:right;padding:13px 14px;margin-bottom:8px;border-radius:12px;border:1.5px solid var(--color-border);background:var(--color-surface);font-family:inherit;font-size:14px;cursor:pointer;color:var(--color-text)}
      .st-opt.correct{background:#d1fae5;border-color:#10b981;color:#065f46;font-weight:700}
      .st-opt.wrong{background:#fee2e2;border-color:#ef4444;color:#991b1b;font-weight:700}
      .st-why{border-radius:12px;padding:12px;font-size:13px;line-height:1.8;margin-top:8px;background:#fef3c7;color:#92400e}
      .st-timer{font-size:44px;font-weight:800;text-align:center;color:var(--color-brand-primary);direction:ltr}
      .st-row{display:flex;gap:8px;flex-wrap:wrap}
      .st-row .btn-primary{flex:1}
      .st-badge{display:inline-block;background:var(--color-surface-muted);border:1px solid var(--color-border);border-radius:999px;padding:2px 10px;font-size:11px;font-weight:700;color:var(--color-brand-primary)}
      .st-empty{text-align:center;padding:24px;color:var(--color-text-muted);font-size:13px;border:1px dashed var(--color-border);border-radius:16px;background:var(--color-surface)}
      .st-input{width:100%;padding:12px 14px;border-radius:12px;border:1.5px solid var(--color-border);background:var(--color-surface-muted);font-family:inherit;font-size:14px;color:var(--color-text);margin-bottom:8px}
    `;
    document.head.appendChild(style);
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function subjectName(id) {
    const s = SUBJECTS.find(function (x) { return x.id === id; });
    return s ? s.name : id;
  }
  function shuffle(a) {
    const arr = a.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  let rootEl = null, ctxRef = null, timers = [];
  function later(fn, ms) { const id = setInterval(fn, ms); timers.push(id); return id; }
  function cleanup() { timers.forEach(clearInterval); timers = []; }

  /* ===================== التقدّم المحفوظ ===================== */
  function storeKey() {
    const uid = ctxRef && ctxRef.state && ctxRef.state.user ? ctxRef.state.user.id : "guest";
    return "chatpro_study_" + uid;
  }
  function loadProgress() {
    try {
      return JSON.parse(localStorage.getItem(storeKey()) || "{}");
    } catch (_) { return {}; }
  }
  function saveProgress(p) {
    try { localStorage.setItem(storeKey(), JSON.stringify(p)); } catch (_) {}
  }
  function touchStreak(p) {
    const today = new Date().toDateString();
    p.days = p.days || [];
    if (!p.days.includes(today)) p.days.push(today);
    let streak = 0;
    const d = new Date();
    while (p.days.includes(d.toDateString())) { streak++; d.setDate(d.getDate() - 1); }
    p.streak = streak;
    return p;
  }

  /* ===================== نماذج ثلاثية الأبعاد (Canvas) ===================== */
  function shapeData(kind) {
    const pts = [], edges = [];
    function add(p) { pts.push(p); return pts.length - 1; }
    if (kind === "axes") {
      const o = add([0, 0, 0]);
      [[1.4,0,0],[-1.4,0,0],[0,1.4,0],[0,-1.4,0],[0,0,1.4],[0,0,-1.4]].forEach(function (p) { edges.push([o, add(p)]); });
      // نقطة مثال (2,3,6) مُصغّرة
      add([0.4, 0.6, 1.2]);
    } else if (kind === "cube") {
      const v = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
      v.forEach(add);
      [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(function (e) { edges.push(e); });
    } else if (kind === "pyramid") {
      [[-1,-0.7,-1],[1,-0.7,-1],[1,-0.7,1],[-1,-0.7,1],[0,1.1,0]].forEach(add);
      [[0,1],[1,2],[2,3],[3,0],[0,4],[1,4],[2,4],[3,4]].forEach(function (e) { edges.push(e); });
    } else if (kind === "cone") {
      const apex = add([0, 1.2, 0]); let prev = null, first = null;
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const idx = add([Math.cos(a), -0.9, Math.sin(a)]);
        if (first === null) first = idx;
        if (prev !== null) edges.push([prev, idx]);
        if (i % 6 === 0) edges.push([apex, idx]);
        prev = idx;
      }
    } else if (kind === "sphere") {
      for (let ring = 0; ring <= 6; ring++) {
        const phi = (ring / 6) * Math.PI, r = Math.sin(phi), y = Math.cos(phi);
        let prev = null;
        for (let i = 0; i <= 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const idx = add([r * Math.cos(a), y, r * Math.sin(a)]);
          if (prev !== null) edges.push([prev, idx]);
          prev = idx;
        }
      }
      for (let m = 0; m < 6; m++) {
        const a = (m / 6) * Math.PI; let prev = null;
        for (let i = 0; i <= 24; i++) {
          const phi = (i / 24) * Math.PI * 2;
          const idx = add([Math.sin(phi) * Math.cos(a), Math.cos(phi), Math.sin(phi) * Math.sin(a)]);
          if (prev !== null) edges.push([prev, idx]);
          prev = idx;
        }
      }
    } else if (kind === "molecule") {
      add([0, 0.25, 0]); add([-0.95, -0.55, 0.35]); add([0.95, -0.55, -0.35]);
      edges.push([0, 1], [0, 2]);
    }
    return { pts: pts, edges: edges };
  }

  function mountModel(canvas, kind) {
    const g = canvas.getContext("2d");
    let rx = -0.5, ry = 0.7, dragging = false, lx = 0, ly = 0, swing = 0;
    const data = kind === "pendulum" ? null : shapeData(kind);
    function resize() {
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(280, r.width) * 2;
      canvas.height = 520;
    }
    resize();
    function project(p) {
      let x = p[0], y = p[1], z = p[2];
      const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
      let x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      let y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      const scale = canvas.height * 0.30 * (1 + z2 * 0.12);
      return [canvas.width / 2 + x1 * scale, canvas.height / 2 - y1 * scale, z2];
    }
    function draw() {
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.lineWidth = 3;
      if (kind === "pendulum") {
        swing += 0.03;
        const ang = Math.sin(swing) * 0.55;
        const ox = canvas.width / 2, oy = 50, len = canvas.height * 0.72;
        const bx = ox + Math.sin(ang) * len, by = oy + Math.cos(ang) * len;
        g.strokeStyle = "#7c3aed"; g.beginPath(); g.moveTo(ox - 130, oy); g.lineTo(ox + 130, oy); g.stroke();
        g.strokeStyle = "#6b7280"; g.beginPath(); g.moveTo(ox, oy); g.lineTo(bx, by); g.stroke();
        g.fillStyle = "#ec4899"; g.beginPath(); g.arc(bx, by, 34, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#1e1b4b"; g.font = "bold 26px Cairo, sans-serif"; g.textAlign = "center";
        g.fillText("T = 2π √(L/g)", ox, canvas.height - 24);
        return;
      }
      const proj = data.pts.map(project);
      const colors = ["#ef4444", "#10b981", "#3b82f6"];
      data.edges.forEach(function (e, i) {
        g.strokeStyle = kind === "axes" ? colors[Math.floor(i / 2) % 3] : "#7c3aed";
        g.globalAlpha = 0.9;
        g.beginPath(); g.moveTo(proj[e[0]][0], proj[e[0]][1]); g.lineTo(proj[e[1]][0], proj[e[1]][1]); g.stroke();
      });
      g.globalAlpha = 1;
      proj.forEach(function (p, i) {
        const big = kind === "molecule";
        g.fillStyle = big ? (i === 0 ? "#ef4444" : "#f8fafc") : "#ec4899";
        g.strokeStyle = "#7c3aed";
        g.beginPath(); g.arc(p[0], p[1], big ? (i === 0 ? 44 : 28) : 7, 0, Math.PI * 2); g.fill(); g.stroke();
      });
      if (kind === "axes") {
        g.font = "bold 30px Cairo, sans-serif"; g.textAlign = "center";
        g.fillStyle = "#ef4444"; g.fillText("x", proj[1][0] + 22, proj[1][1]);
        g.fillStyle = "#10b981"; g.fillText("y", proj[3][0], proj[3][1] - 18);
        g.fillStyle = "#3b82f6"; g.fillText("z", proj[5][0] + 22, proj[5][1]);
      }
      if (kind === "molecule") {
        g.font = "bold 30px Cairo, sans-serif"; g.textAlign = "center"; g.fillStyle = "#fff";
        g.fillText("O", proj[0][0], proj[0][1] + 10);
        g.fillStyle = "#1e1b4b";
        g.fillText("H", proj[1][0], proj[1][1] + 10);
        g.fillText("H", proj[2][0], proj[2][1] + 10);
      }
    }
    draw();
    if (kind === "pendulum") later(draw, 33);
    canvas.addEventListener("pointerdown", function (e) { dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      ry += (e.clientX - lx) * 0.01; rx += (e.clientY - ly) * 0.01;
      rx = Math.max(-1.4, Math.min(1.4, rx));
      lx = e.clientX; ly = e.clientY; draw();
    });
    canvas.addEventListener("pointerup", function () { dragging = false; });
  }

  /* ===================== الواجهات ===================== */
  function header(title, backFn) {
    return `<div class="st-head"><h2>${esc(title)}</h2>
      <button class="btn-secondary" id="stBack">← رجوع</button></div>`;
  }
  function bindBack(fn) {
    const b = rootEl.querySelector("#stBack");
    if (b) b.onclick = fn;
  }

  function renderHome() {
    cleanup();
    const p = touchStreak(loadProgress()); saveProgress(p);
    const answered = p.answered || 0, correct = p.correct || 0;
    const pct = answered ? Math.round((correct / answered) * 100) : 0;
    rootEl.innerHTML = `<div class="st-wrap">
      <div class="st-head"><h2>📚 دراستي</h2>
        <button class="btn-secondary" id="stHome">← الرئيسية</button></div>
      <div class="st-hero"><h3>مناهج ثالث ثانوي بين يديك</h3>
        <p>دروس تفاعلية بنماذج ثلاثية الأبعاد، حلول تمارين خطوة بخطوة، تدريب وامتحانات وزارية بتصحيح فوري. بالتوفيق في سنة التخرج 🌟</p></div>
      <div class="st-stats">
        <div class="st-stat"><b>${p.streak || 0} 🔥</b><span>أيام متتالية</span></div>
        <div class="st-stat"><b>${answered}</b><span>سؤال أجبته</span></div>
        <div class="st-stat"><b>${pct}%</b><span>نسبة الصواب</span></div>
      </div>
      <div class="st-actions">
        <button class="st-action" id="stTrain"><span class="ic">🎯</span><b>تدريب</b><span>تصحيح فوري مع الشرح</span></button>
        <button class="st-action" id="stExam"><span class="ic">⏱️</span><b>امتحان مؤقّت</b><span>10 أسئلة في 10 دقائق</span></button>
        <button class="st-action" id="stMistakes"><span class="ic">🧩</span><b>مراجعة أخطائي</b><span>${(p.mistakes || []).length} سؤال للمراجعة</span></button>
        <button class="st-action" id="stTimer"><span class="ic">🍅</span><b>مؤقّت مذاكرة</b><span>25 دقيقة تركيز</span></button>
      </div>
      <h3 style="margin:4px 0 0;font-size:16px">📖 المناهج</h3>
      <div class="st-grid">${SUBJECTS.map(function (s) {
        return `<button class="st-subject" data-subject="${s.id}"><span class="ic">${s.icon}</span><b>${esc(s.name)}</b><span>${s.lessons.length} دروس</span></button>`;
      }).join("")}</div>
      <button class="st-item" id="stMaterials"><b>☁️ موادّي المرفوعة</b><span>صور وملفات دروسك محفوظة في Cloudinary</span></button>
    </div>`;
    rootEl.querySelector("#stHome").onclick = function () { ctxRef.switchView("home"); };
    rootEl.querySelector("#stTrain").onclick = function () { renderQuiz("train"); };
    rootEl.querySelector("#stExam").onclick = function () { renderQuiz("exam"); };
    rootEl.querySelector("#stMistakes").onclick = renderMistakes;
    rootEl.querySelector("#stTimer").onclick = renderTimer;
    rootEl.querySelector("#stMaterials").onclick = renderMaterials;
    rootEl.querySelectorAll("[data-subject]").forEach(function (b) {
      b.onclick = function () { renderSubject(b.getAttribute("data-subject")); };
    });
  }

  function renderSubject(id) {
    cleanup();
    const s = SUBJECTS.find(function (x) { return x.id === id; });
    if (!s) return renderHome();
    rootEl.innerHTML = `<div class="st-wrap">${header(s.icon + " " + s.name)}
      <div class="st-list">${s.lessons.map(function (l) {
        return `<button class="st-item" data-lesson="${l.id}"><b>${esc(l.title)}</b>
          <span>${l.body ? "درس تفاعلي" + (l.model ? " • نموذج ثلاثي الأبعاد" : "") + (l.example ? " • حل تمرين" : "") : "قريباً ⏳"}</span></button>`;
      }).join("")}</div>
      <button class="btn-primary" id="stSubTrain">🎯 تدرّب على ${esc(s.name)}</button>
    </div>`;
    bindBack(renderHome);
    rootEl.querySelector("#stSubTrain").onclick = function () { renderQuiz("train", id); };
    rootEl.querySelectorAll("[data-lesson]").forEach(function (b) {
      b.onclick = function () { renderLesson(s, b.getAttribute("data-lesson")); };
    });
  }

  function renderLesson(subject, lessonId) {
    cleanup();
    const l = subject.lessons.find(function (x) { return x.id === lessonId; });
    if (!l) return renderSubject(subject.id);
    const p = touchStreak(loadProgress());
    p.read = p.read || {};
    p.read[l.id] = true;
    saveProgress(p);
    rootEl.innerHTML = `<div class="st-wrap">${header(l.title)}
      <div class="st-panel"><span class="st-badge">${esc(subject.name)}</span>
      ${l.body ? l.body.map(function (t) { return `<p>${esc(t)}</p>`; }).join("")
               : `<p>هذا الدرس قيد الإعداد، وسيُضاف محتواه قريباً بإذن الله ⏳</p>`}
      ${l.model ? `<canvas class="st-canvas" id="stModel"></canvas><div class="st-hint">👆 اسحب النموذج لتدويره ثلاثي الأبعاد</div>` : ""}
      </div>
      ${l.example ? `<div class="st-example"><h3 style="margin:0 0 6px;font-size:15px">✏️ حل تمرين خطوة بخطوة</h3>
        <p style="margin:0;font-size:14px;line-height:1.9">${esc(l.example.q)}</p>
        <div id="stSteps" class="hidden"><ol>${l.example.steps.map(function (t) { return `<li>${esc(t)}</li>`; }).join("")}</ol>
        <p style="margin:0;font-weight:800;color:var(--color-brand-primary)">الإجابة: ${esc(l.example.answer)}</p></div>
        <button class="btn-secondary" id="stShowSteps" style="margin-top:10px">👀 أظهر الحل</button></div>` : ""}
      <button class="btn-primary" id="stLessonTrain">🎯 تدرّب بأسئلة ${esc(subject.name)}</button>
    </div>`;
    bindBack(function () { renderSubject(subject.id); });
    if (l.model) mountModel(rootEl.querySelector("#stModel"), l.model);
    const show = rootEl.querySelector("#stShowSteps");
    if (show) show.onclick = function () {
      const box = rootEl.querySelector("#stSteps");
      const open = box.classList.toggle("hidden");
      show.textContent = open ? "👀 أظهر الحل" : "🙈 أخفِ الحل";
    };
    rootEl.querySelector("#stLessonTrain").onclick = function () { renderQuiz("train", subject.id); };
  }

  function renderQuiz(mode, subjectId) {
    cleanup();
    let pool = QUESTIONS.filter(function (q) { return !subjectId || q.s === subjectId; });
    pool = shuffle(pool);
    if (mode === "exam") pool = pool.slice(0, 10);
    let idx = 0, score = 0, answeredCount = 0, seconds = mode === "exam" ? 600 : 0, finished = false;

    function finish() {
      if (finished) return;
      finished = true; cleanup();
      const p = touchStreak(loadProgress());
      p.answered = (p.answered || 0) + answeredCount;
      p.correct = (p.correct || 0) + score;
      if (mode === "exam") { p.exams = (p.exams || 0) + 1; p.lastExam = score * 2; }
      saveProgress(p);
      rootEl.innerHTML = `<div class="st-wrap">${header(mode === "exam" ? "نتيجة الامتحان" : "انتهى التدريب")}
        <div class="st-panel" style="text-align:center">
          <div style="font-size:44px">${score >= answeredCount * 0.8 ? "🏆" : score >= answeredCount * 0.5 ? "👏" : "💪"}</div>
          <h3>${mode === "exam" ? "درجتك: " + (score * 2) + " / 20" : "أجبت صواباً عن " + score + " من " + answeredCount}</h3>
          <p>أخطاؤك محفوظة في «مراجعة أخطائي» لتتدرّب عليها.</p>
          <div class="st-row"><button class="btn-primary" id="stAgain">🔁 مرة أخرى</button>
          <button class="btn-secondary" id="stToHome">📚 دراستي</button></div>
        </div></div>`;
      bindBack(renderHome);
      rootEl.querySelector("#stAgain").onclick = function () { renderQuiz(mode, subjectId); };
      rootEl.querySelector("#stToHome").onclick = renderHome;
    }

    function show() {
      if (idx >= pool.length) return finish();
      const q = pool[idx];
      rootEl.innerHTML = `<div class="st-wrap">${header(mode === "exam" ? "⏱️ امتحان مؤقّت" : "🎯 تدريب")}
        <div class="st-row" style="justify-content:space-between;align-items:center">
          <span class="st-badge">${esc(subjectName(q.s))}</span>
          <span class="st-badge">سؤال ${idx + 1} / ${pool.length}</span>
          ${mode === "exam" ? `<span class="st-badge" id="stClock">⏱️ ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}</span>` : ""}
        </div>
        <div class="st-panel"><div class="st-q">${esc(q.q)}</div>
          ${q.options.map(function (o, i) { return `<button class="st-opt" data-opt="${i}">${esc(o)}</button>`; }).join("")}
          <div id="stFeedback"></div>
        </div></div>`;
      bindBack(renderHome);
      rootEl.querySelectorAll("[data-opt]").forEach(function (b) {
        b.onclick = function () {
          const choice = Number(b.getAttribute("data-opt"));
          answeredCount++;
          const right = choice === q.answer;
          if (right) score++;
          const p = loadProgress();
          p.mistakes = p.mistakes || [];
          const key = q.q;
          if (!right && !p.mistakes.some(function (m) { return m.q === key; })) {
            p.mistakes.push({ q: q.q, options: q.options, answer: q.answer, why: q.why, s: q.s, picked: choice });
          }
          if (right) p.mistakes = p.mistakes.filter(function (m) { return m.q !== key; });
          saveProgress(p);
          if (mode === "exam") { idx++; show(); return; }
          rootEl.querySelectorAll("[data-opt]").forEach(function (x) {
            x.disabled = true;
            const i = Number(x.getAttribute("data-opt"));
            if (i === q.answer) x.classList.add("correct");
            else if (i === choice) x.classList.add("wrong");
          });
          rootEl.querySelector("#stFeedback").innerHTML =
            `<div class="st-why">${right ? "✅ أحسنت! " : "❌ ليست الإجابة الصحيحة. "}${esc(q.why)}</div>
             <button class="btn-primary" id="stNext" style="margin-top:10px">${idx + 1 >= pool.length ? "🏁 النتيجة" : "التالي ←"}</button>`;
          rootEl.querySelector("#stNext").onclick = function () { idx++; show(); };
        };
      });
    }
    if (mode === "exam") {
      later(function () {
        seconds--;
        const clock = rootEl.querySelector("#stClock");
        if (clock) clock.textContent = "⏱️ " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
        if (seconds <= 0) finish();
      }, 1000);
    }
    show();
  }

  function renderMistakes() {
    cleanup();
    const p = loadProgress();
    const list = p.mistakes || [];
    rootEl.innerHTML = `<div class="st-wrap">${header("🧩 مراجعة أخطائي")}
      ${list.length ? `<div class="st-list">${list.map(function (m, i) {
        return `<div class="st-panel"><span class="st-badge">${esc(subjectName(m.s))}</span>
          <div class="st-q" style="margin-top:8px">${esc(m.q)}</div>
          <p>إجابتك: <b style="color:#991b1b">${esc(m.options[m.picked] || "—")}</b></p>
          <p>الصواب: <b style="color:#065f46">${esc(m.options[m.answer])}</b></p>
          <div class="st-why">💡 ${esc(m.why)}</div>
          <button class="btn-secondary" data-del="${i}" style="margin-top:10px">✓ فهمتها، احذفها</button></div>`;
      }).join("")}</div>`
      : `<div class="st-empty">🎉 لا أخطاء محفوظة. تدرّب وستظهر هنا الأسئلة التي تخطئ فيها لمراجعتها.</div>`}
    </div>`;
    bindBack(renderHome);
    rootEl.querySelectorAll("[data-del]").forEach(function (b) {
      b.onclick = function () {
        const pp = loadProgress();
        pp.mistakes.splice(Number(b.getAttribute("data-del")), 1);
        saveProgress(pp);
        renderMistakes();
      };
    });
  }

  function renderTimer() {
    cleanup();
    let total = 25 * 60, left = total, running = false;
    rootEl.innerHTML = `<div class="st-wrap">${header("🍅 مؤقّت مذاكرة")}
      <div class="st-panel" style="text-align:center">
        <p>ركّز 25 دقيقة، ثم خذ استراحة قصيرة. خطوة صغيرة كل يوم تصنع التفوق 🌟</p>
        <div class="st-timer" id="stTime">25:00</div>
        <div class="st-row" style="margin-top:12px">
          <button class="btn-primary" id="stStart">▶️ ابدأ</button>
          <button class="btn-secondary" id="stReset">↺ إعادة</button>
        </div>
        <div class="st-row" style="margin-top:8px;justify-content:center">
          ${[15, 25, 45].map(function (m) { return `<button class="btn-secondary" data-min="${m}">${m} دقيقة</button>`; }).join("")}
        </div>
      </div></div>`;
    bindBack(renderHome);
    const label = rootEl.querySelector("#stTime");
    function paint() { label.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"); }
    rootEl.querySelector("#stStart").onclick = function () {
      running = !running;
      this.textContent = running ? "⏸️ إيقاف مؤقت" : "▶️ ابدأ";
      if (running) {
        later(function () {
          if (!running) return;
          left--; paint();
          if (left <= 0) {
            cleanup(); running = false;
            const p = touchStreak(loadProgress());
            p.focusSessions = (p.focusSessions || 0) + 1;
            saveProgress(p);
            if (ctxRef && ctxRef.toast) ctxRef.toast("🎉 انتهت جلسة المذاكرة، أحسنت!");
            left = total; paint();
          }
        }, 1000);
      }
    };
    rootEl.querySelector("#stReset").onclick = function () { left = total; paint(); };
    rootEl.querySelectorAll("[data-min]").forEach(function (b) {
      b.onclick = function () { total = left = Number(b.getAttribute("data-min")) * 60; paint(); };
    });
  }

  /* ===== مواد مرفوعة إلى Cloudinary (الرابط فقط يُحفظ محلياً) ===== */
  function renderMaterials() {
    cleanup();
    const p = loadProgress();
    const mats = p.materials || [];
    rootEl.innerHTML = `<div class="st-wrap">${header("☁️ موادّي المرفوعة")}
      <div class="st-panel"><h3>إضافة مادة دراسية</h3>
        <p>ارفع صورة درس أو ملف PDF، وسيُحفظ في Cloudinary حتى لا تمتلئ مساحة قاعدة البيانات.</p>
        <input class="st-input" id="stMatTitle" placeholder="عنوان المادة (مثال: ملخص الفيزياء)">
        <input class="st-input" type="file" id="stMatFile" accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt">
        <button class="btn-primary" id="stMatUpload">☁️ رفع إلى Cloudinary</button>
        <div id="stMatStatus" style="font-size:13px;margin-top:8px"></div>
      </div>
      ${mats.length ? `<div class="st-list">${mats.map(function (m, i) {
        return `<div class="st-panel"><b>${esc(m.title)}</b>
          <p style="font-size:12px;color:var(--color-text-muted)">${esc(m.name || "")}</p>
          ${m.resource_type === "image" ? `<img src="${esc(m.url)}" style="width:100%;border-radius:12px" alt="">` : ""}
          <div class="st-row" style="margin-top:8px">
            <a class="btn-secondary" href="${esc(m.url)}" target="_blank" rel="noopener" style="text-decoration:none">فتح المادة</a>
            <button class="btn-secondary" data-matdel="${i}">حذف من القائمة</button>
          </div></div>`;
      }).join("")}</div>`
      : `<div class="st-empty">لا مواد مرفوعة بعد. ارفع أول ملخص أو صورة درس 📄</div>`}
    </div>`;
    bindBack(renderHome);
    rootEl.querySelectorAll("[data-matdel]").forEach(function (b) {
      b.onclick = function () {
        const pp = loadProgress();
        pp.materials.splice(Number(b.getAttribute("data-matdel")), 1);
        saveProgress(pp);
        renderMaterials();
      };
    });
    rootEl.querySelector("#stMatUpload").onclick = async function () {
      const fileInput = rootEl.querySelector("#stMatFile");
      const title = rootEl.querySelector("#stMatTitle").value.trim();
      const status = rootEl.querySelector("#stMatStatus");
      const file = fileInput.files && fileInput.files[0];
      if (!file) { status.textContent = "اختر ملفاً أولاً 📄"; return; }
      if (!window.CLCloud) { status.textContent = "خدمة الرفع غير متاحة الآن"; return; }
      this.disabled = true;
      try {
        const up = await window.CLCloud.uploadAuto(file, function (pct) {
          status.textContent = "جارٍ الرفع إلى Cloudinary… " + pct + "%";
        });
        const pp = loadProgress();
        pp.materials = pp.materials || [];
        pp.materials.unshift({
          title: title || file.name, name: file.name,
          url: up.url, public_id: up.cloudinary_public_id,
          resource_type: up.resource_type, at: new Date().toISOString()
        });
        saveProgress(pp);
        if (ctxRef && ctxRef.toast) ctxRef.toast("✅ رُفعت المادة إلى Cloudinary");
        renderMaterials();
      } catch (e) {
        status.textContent = "تعذّر الرفع: " + (e && e.message ? e.message : "خطأ غير معروف");
        this.disabled = false;
      }
    };
  }

  window.StudyPro = {
    render: function (el, ctx) { rootEl = el; ctxRef = ctx; renderHome(); },
    cleanup: cleanup
  };
})();

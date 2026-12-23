// Single source of truth for the Terms of Service and Privacy Policy.
// Both the /Terms page and the modal on the registration review step render
// from these arrays, so the two can never drift apart.
//
// Every string is { en, zh }. The Chinese was translated by Claude and still
// wants a native-speaker pass before launch — legal wording carries more risk
// than UI copy. pick() also accepts a plain string, so a new item may be added
// in English first and translated later.

export const LEGAL_VERSION = "2026-12-22";
export const LEGAL_EFFECTIVE_DATE = "12/22/2026";

export const pick = (value, lang) =>
  typeof value === "string" ? value : (value[lang] ?? value.en);

export const LEGAL_SCOPE = {
  en: "These Terms of Service and Privacy Policy apply to the Hello Chinese website, registration process, and related programs.",
  zh: "本《服务条款》与《隐私政策》适用于 Hello Chinese 网站、报名流程及相关课程项目。",
};

export const LEGAL_AGREEMENT = {
  en: "By registering for a Hello Chinese weekend language learning program, the parent or legal guardian confirms that they have reviewed and agree to the Terms of Service and acknowledge the Privacy Policy below.",
  zh: "为孩子报名 Hello Chinese 周末中文课程时，家长或法定监护人确认已阅读并同意以下《服务条款》，并已知悉《隐私政策》。",
};

// Media consent is voluntary and is recorded once per household.
// Keep both the enrollment screen and legacy enrollment exports in sync.
export const CHILD_PRIVACY_COPY = {
  privacyTitle: { en: "Student Privacy & Media Consent", zh: "学生隐私与肖像授权" },
  privacySummary: {
    en: "We use student and family information to administer enrollment, arrange classes, support learning and safety, and communicate with families. We use trusted service providers to support registration management and family communications.",
    zh: "我们使用学生及家庭信息进行报名管理、分班安排、学习支持、安全保障和家校沟通，并使用可信赖的服务提供商支持报名管理与家校沟通。",
  },
  privacyPromise: {
    en: "We never sell personal information or share it outside the Hello Chinese team.",
    zh: "我们绝不会出售个人信息，也不会将个人信息分享给 Hello Chinese 团队以外的其他人员或机构。",
  },
  privacyConsent: {
    en: "As a parent or legal guardian, I authorize Hello Chinese to photograph and record the children listed in this registration during classes, cultural events, and related program activities, and to use their photographs, videos, and recorded voices for Hello Chinese educational and promotional purposes. This includes our official website, social media, brochures, flyers, and other printed or digital program marketing materials.",
    zh: "作为家长或法定监护人，我授权 Hello Chinese 在课堂、文化活动及其他相关项目活动中为本次报名的孩子拍摄照片、录制视频，并将其照片、视频及录制的声音用于 Hello Chinese 的教育展示与项目宣传，包括官方网站、社交媒体、宣传册、宣传海报及其他印刷或数字宣传材料。",
  },
  privacyQuestion: { en: "Do you grant the media permission described above?", zh: "您是否同意上述肖像授权？" },
  privacyYes: { en: "Yes — I give permission", zh: "是 — 我同意授权" },
  privacyNo: { en: "No — I do not give permission", zh: "否 — 我不同意授权" },
  privacyHint: {
    en: "Optional — your decision will not affect enrollment. If you select No, we will not intentionally photograph or record your children during program activities or publish identifiable media of them without separate permission. You may withdraw permission for future use by contacting Hello Chinese. If your children have different consent preferences, please select No and contact us.",
    zh: "自愿授权，不影响报名。若选择“否”，我们不会在项目活动中主动拍摄或录制您的孩子，也不会未经另行授权发布可识别其身份的影像。您可联系 Hello Chinese 撤回今后的使用授权。若多个孩子的授权意愿不同，请选择“否”并联系我们。",
  },
};

export const TERMS_SECTIONS = [
  {
    title: { en: "1. Enrollment", zh: "一、报名" },
    items: [
      {
        en: "Enrollment is subject to class availability, program capacity, and appropriate student placement.",
        zh: "报名须视班级名额、项目容量及合适的分班安排而定。",
      },
      {
        en: "Hello Chinese may recommend or adjust a student's class placement based on proficiency, learning background, instructional needs, class size, and teacher assessment.",
        zh: "Hello Chinese 可根据学生的能力水平、学习背景、教学需要、班级人数及教师评估，建议或调整学生的分班。",
      },
      {
        en: "Registration is considered complete once the required registration information has been submitted and enrollment has been confirmed by Hello Chinese.",
        zh: "在所需报名信息提交完成、并经 Hello Chinese 确认后，报名即视为完成。",
      },
    ],
  },
  {
    title: {
      en: "2. Tuition, Dates & Program Information",
      zh: "二、学费、日期与项目信息",
    },
    items: [
      {
        en: "Tuition, available dates, program options, and applicable fees will be displayed or communicated as part of the enrollment process.",
        zh: "学费、可选日期、课程选项及相关费用，将在报名过程中显示或另行告知。",
      },
      {
        en: "The Hello Chinese website is used for program information and registration. Payments are not processed through the website.",
        zh: "Hello Chinese 网站用于提供项目信息与报名，付款不通过网站处理。",
      },
      {
        en: "Program schedules, instructors, class arrangements, locations, curriculum, or other program details may be adjusted when reasonably necessary. Families will be notified of significant changes when appropriate.",
        zh: "课程时间、授课教师、班级设置、上课地点、教学内容或其他项目细节，可在合理必要时进行调整。如有重要变更，我们会适时通知家庭。",
      },
    ],
  },
  {
    title: {
      en: "3. Absences, Credits & Make-Up Classes",
      zh: "三、缺课、课时补偿与补课",
    },
    items: [
      {
        en: "Families should notify Hello Chinese as early as possible when a student will be absent.",
        zh: "学生如需缺课，请尽早通知 Hello Chinese。",
      },
      {
        en: "Eligibility for credits, rescheduling, or make-up classes may vary by program and is subject to availability.",
        zh: "课时补偿、改期或补课的适用条件因项目而异，并视名额情况而定。",
      },
      {
        en: "Any specific cancellation, credit, or make-up policy communicated during registration will apply to that enrollment.",
        zh: "报名时告知的具体取消、课时补偿或补课政策，适用于该次报名。",
      },
      {
        en: "If Hello Chinese cancels a class, an appropriate alternative may be provided.",
        zh: "如 Hello Chinese 取消课程，我们会提供适当的替代安排。",
      },
    ],
  },
  {
    title: { en: "4. Student Information & Safety", zh: "四、学生信息与安全" },
    items: [
      {
        en: "Parents and guardians are responsible for providing accurate and relevant information necessary for their child's participation, including emergency contact information and any applicable allergy, accessibility, or other relevant information.",
        zh: "家长与监护人须提供孩子参加课程所需的准确且相关的信息，包括紧急联系人信息，以及适用的过敏、无障碍需求或其他相关信息。",
      },
      {
        en: "Families should notify Hello Chinese if important student information changes.",
        zh: "学生的重要信息如有变更，请通知 Hello Chinese。",
      },
    ],
  },
  {
    title: { en: "5. Photos, Videos & Media Consent", zh: "五、照片、视频与肖像授权" },
    items: [
      {
        en: "With voluntary permission from a parent or legal guardian, Hello Chinese may photograph and record enrolled children during classes, cultural events, and related program activities. Permission applies to the children listed in the registration and is not a condition of enrollment.",
        zh: "在取得家长或法定监护人的自愿授权后，Hello Chinese 可在课堂、文化活动及其他相关项目活动中为报名儿童拍摄照片、录制视频。授权适用于本次报名中列出的孩子，并非报名的必要条件。",
      },
      {
        en: "Authorized photographs, videos, and recorded voices may be reproduced, edited for presentation, and published for Hello Chinese educational and promotional purposes, including on its official website, social media, brochures, flyers, and other printed or digital program marketing materials. Some of these materials may be publicly accessible.",
        zh: "经授权的照片、视频及录制的声音，可为 Hello Chinese 的教育展示与项目宣传进行复制、适当编辑和发布，包括官方网站、社交媒体、宣传册、宣传海报及其他印刷或数字宣传材料。部分材料可能对公众开放。",
      },
      {
        en: "Hello Chinese will not publish a child's full name, school, contact details, or other private registration information alongside media without separate permission, and will not sell the child's media or authorize unrelated third-party advertising.",
        zh: "未经另行授权，Hello Chinese 不会随影像公开孩子的全名、就读学校、联系方式或其他私人报名信息，也不会出售孩子的影像或授权无关第三方用于广告。",
      },
      {
        en: "If permission is not granted, we will not intentionally photograph or record the child during program activities or publish identifiable media of the child without separate permission. Incidental appearances will be omitted, cropped, or obscured before publication.",
        zh: "若未获授权，我们不会在项目活动中主动拍摄或录制该孩子，也不会未经另行授权发布可识别其身份的影像。若孩子意外出现在画面中，将在发布前删除、裁去或遮挡相关部分。",
      },
      {
        en: "Parents or legal guardians may withdraw media consent for future use by contacting hello.nihao.chinese@gmail.com. We will stop new uses and take reasonable steps to remove identifiable media from channels we control upon request; previously distributed printed materials or independent third-party copies may not be retrievable.",
        zh: "家长或法定监护人可通过 hello.nihao.chinese@gmail.com 撤回今后的媒体使用授权。收到请求后，我们将停止新的使用，并采取合理措施移除我们所控制渠道中的可识别影像；已经发放的印刷材料或第三方独立留存的副本可能无法收回。",
      },
    ],
  },
  {
    title: { en: "6. Website Registration", zh: "六、网站报名" },
    items: [
      {
        en: "The Hello Chinese website is intended to provide program information and allow families to submit registration information.",
        zh: "Hello Chinese 网站旨在提供项目信息，并供家庭提交报名信息。",
      },
      {
        en: "Parents and guardians are responsible for providing accurate information when completing registration.",
        zh: "家长与监护人须在填写报名时提供准确信息。",
      },
      {
        en: "Program information, availability, dates, and registration options may be updated from time to time.",
        zh: "项目信息、名额、日期与报名选项可能不时更新。",
      },
    ],
  },
];

export const PRIVACY_SECTIONS = [
  {
    title: { en: "1. Information We Collect", zh: "一、我们收集的信息" },
    lead: {
      en: "We collect information reasonably necessary for registration and program administration, which may include:",
      zh: "我们收集报名与项目管理所合理需要的信息，可能包括：",
    },
    items: [
      {
        en: "Parent or guardian name and contact information",
        zh: "家长或监护人的姓名与联系方式",
      },
      {
        en: "Student name, date of birth, age, or grade",
        zh: "学生姓名、出生日期、年龄或年级",
      },
      {
        en: "School or language-learning background",
        zh: "就读学校或中文学习背景",
      },
      { en: "Selected programs and class dates", zh: "所选课程与上课日期" },
      {
        en: "Information voluntarily provided by families regarding learning needs or goals",
        zh: "家庭自愿提供的学习需求或学习目标信息",
      },
      {
        en: "Emergency, allergy, or other relevant student information",
        zh: "紧急联系、过敏或其他相关的学生信息",
      },
      {
        en: "Photo and video consent preferences",
        zh: "照片与视频的授权意愿",
      },
      { en: "Program-related communications", zh: "与项目相关的沟通记录" },
    ],
    note: {
      en: "Registration is intended to be completed by a parent or legal guardian.",
      zh: "报名应由家长或法定监护人完成。",
    },
  },
  {
    title: { en: "2. How We Use Information", zh: "二、我们如何使用信息" },
    items: [
      {
        en: "Information provided through registration is used for Hello Chinese internal program purposes, including registration, class organization, student placement, family communication, instruction, scheduling, attendance, student support, and safety.",
        zh: "通过报名提供的信息，用于 Hello Chinese 的内部项目用途，包括报名、班级组织、学生分班、家庭沟通、教学、排课、出勤、学生支持与安全。",
      },
      {
        en: "Personal information is not sold or used for unrelated commercial purposes. With separate, optional media consent, Hello Chinese may use student photographs, videos, and recorded voices for its educational and promotional purposes as described in Section 5 of the Terms of Service.",
        zh: "个人信息不会被出售，也不会用于无关的商业用途。在取得独立、自愿的媒体授权后，Hello Chinese 可按照《服务条款》第五条，将学生照片、视频及录制的声音用于本机构的教育展示与项目宣传。",
      },
    ],
  },
  {
    title: { en: "3. Children's Information", zh: "三、儿童信息" },
    items: [
      {
        en: "Information relating to children is intended to be provided by a parent or legal guardian.",
        zh: "与儿童有关的信息应由家长或法定监护人提供。",
      },
      {
        en: "Children are not intended to independently create accounts or register themselves through the Hello Chinese website.",
        zh: "儿童不应自行在 Hello Chinese 网站创建账户或独立报名。",
      },
      {
        en: "Parents and guardians may contact Hello Chinese regarding their child's information.",
        zh: "家长与监护人可联系 Hello Chinese，咨询其孩子的信息。",
      },
    ],
  },
  {
    title: { en: "4. Information Storage & Privacy", zh: "四、信息存储与隐私" },
    items: [
      {
        en: "Registration information is maintained for internal program and administrative purposes.",
        zh: "报名信息因内部项目与行政管理目的而保存。",
      },
      {
        en: "Access to private student and family records is restricted to team members with a program-related need and service providers processing necessary information to support website hosting, registration records, or email communications.",
        zh: "学生及家庭私人记录仅限因项目运营而需要了解相关信息的团队成员，以及为网站托管、报名记录管理或邮件沟通处理必要信息的服务提供商访问。",
      },
      {
        en: "We take reasonable measures to protect personal information from unauthorized access, use, or disclosure.",
        zh: "我们采取合理措施保护个人信息，防止未经授权的访问、使用或披露。",
      },
      {
        en: "Information is retained only for as long as reasonably necessary for program, administrative, safety, or recordkeeping purposes.",
        zh: "信息的保存期限，仅为项目、行政、安全或存档记录所合理需要的时间。",
      },
    ],
  },
  {
    title: { en: "5. Parent & Guardian Requests", zh: "五、家长与监护人的请求" },
    items: [
      {
        en: "Parents and guardians may contact Hello Chinese to request reasonable access to, correction of, updating of, or deletion of information they have provided.",
        zh: "家长与监护人可联系 Hello Chinese，合理请求查阅、更正、更新或删除其所提供的信息。",
      },
      {
        en: "Families may also contact us to update photo and video consent preferences.",
        zh: "家庭也可联系我们，更新照片与视频的授权意愿。",
      },
    ],
  },
  {
    title: { en: "6. Updates & Contact", zh: "六、更新与联系方式" },
    items: [
      {
        en: "These Terms of Service and Privacy Policy may be updated as our programs, registration process, or website change.",
        zh: "随着课程项目、报名流程或网站的变化，本《服务条款》与《隐私政策》可能会更新。",
      },
      {
        en: "The current version and effective date will be posted on the Hello Chinese website.",
        zh: "最新版本及其生效日期将公布在 Hello Chinese 网站上。",
      },
    ],
  },
];

export const LEGAL_CONTACT = {
  name: "Hello Chinese",
  address: { en: "Washington, DC, United States", zh: "美国华盛顿特区" },
  email: "hello.nihao.chinese@gmail.com",
};

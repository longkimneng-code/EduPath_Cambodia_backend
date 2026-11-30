/**
 * Comprehensive 9-Question Major Assessment Bank for Cambodian Students
 * Divided into 3 strategic sections (<= 10 questions total)
 * Each question has pre-defined options and allows custom text input.
 */

export const MAJOR_ASSESSMENT_SECTIONS = [
  {
    id: 1,
    key: 'hobbies_interests',
    title: {
      en: 'Section 1: Hobbies & Personal Interests',
      km: 'ផ្នែកទី១៖ ចំណង់ចំណូលចិត្ត & សកម្មភាពពេលទំនេរ',
    },
    description: {
      en: 'Tell us what activities and tasks you genuinely enjoy doing in your daily life.',
      km: 'ប្រាប់យើងអំពីសកម្មភាព និងកិច្ចការដែលអ្នកពិតជាចូលចិត្តធ្វើក្នុងជីវិតប្រចាំថ្ងៃ។',
    },
    questions: [
      {
        id: 'q1_free_time',
        questionNumber: 1,
        title: {
          en: 'What activities do you enjoy most in your free time?',
          km: 'តើសកម្មភាពអ្វីខ្លះដែលអ្នកចូលចិត្តធ្វើបំផុតនៅពេលទំនេរ?',
        },
        options: [
          {
            id: 'opt1',
            text: {
              en: 'Building websites, coding, gaming, or exploring new technologies',
              km: 'ការបង្កើតវេបសាយ សរសេរកូដ លេងហ្គេម ឬស្វែងយល់បច្ចេកវិទ្យាថ្មីៗ',
            },
          },
          {
            id: 'opt2',
            text: {
              en: 'Drawing, graphic design, photography, or video editing',
              km: 'គូររូប រចនាក្រាហ្វិក ថតរូប ឬកាត់តវីដេអូ',
            },
          },
          {
            id: 'opt3',
            text: {
              en: 'Reading books, analyzing trends, or creative writing',
              km: 'អានសៀវភៅ វិភាគទិន្នន័យ ឬតែងនិពន្ធ',
            },
          },
          {
            id: 'opt4',
            text: {
              en: 'Tinkering with electronics, assembling hardware, or mechanics',
              km: 'ជួសជុលគ្រឿងអេឡិចត្រូនិក គ្រឿងម៉ាស៊ីន ឬរ៉ូបូត',
            },
          },
          {
            id: 'opt5',
            text: {
              en: 'Organizing events, socializing, volunteering, or community projects',
              km: 'រៀបចំកម្មវិធី ទំនាក់ទំនងសង្គម ការងារស្ម័គ្រចិត្ត',
            },
          },
        ],
        allowCustom: true,
        customPlaceholder: {
          en: 'Other hobbies or extra details...',
          km: 'ចំណង់ចំណូលចិត្តផ្សេងទៀត ឬព័ត៌មានលម្អិតបន្ថែម...',
        },
      },
      {
        id: 'q2_task_preference',
        questionNumber: 2,
        title: {
          en: 'What type of challenges or tasks excite you the most?',
          km: 'តើបញ្ហា ឬកិច្ចការបែបណាដែលធ្វើឱ្យអ្នកមានការចាប់អារម្មណ៍ខ្លាំងបំផុត?',
        },
        options: [
          {
            id: 'opt1',
            text: {
              en: 'Solving logical puzzles, algorithms, and automated solutions',
              km: 'ដោះស្រាយលំហាត់តក្កវិទ្យា ក្បួនដោះស្រាយ និងស្វ័យប្រវត្តិកម្ម',
            },
          },
          {
            id: 'opt2',
            text: {
              en: 'Creating visual aesthetics, storytelling, and user experiences',
              km: 'បង្កើតសិល្បៈទស្សនីយភាព ការនិទានរឿង និងបទពិសោធន៍អ្នកប្រើប្រាស់',
            },
          },
          {
            id: 'opt3',
            text: {
              en: 'Helping people directly, addressing health concerns or social issues',
              km: 'ជួយមនុស្សដោយផ្ទាល់ ដោះស្រាយបញ្ហាសុខភាព ឬបញ្ហាសង្គម',
            },
          },
          {
            id: 'opt4',
            text: {
              en: 'Managing budgets, discovering business opportunities, and trading',
              km: 'គ្រប់គ្រងថវិកា ស្វែងរកឱកាសអាជីវកម្ម និងការជួញដូរ',
            },
          },
          {
            id: 'opt5',
            text: {
              en: 'Conducting scientific research, testing theories, and experimenting',
              km: 'ការស្រាវជ្រាវវិទ្យាសាស្ត្រ ការធ្វើតេស្តទ្រឹស្តី និងការពិសោធន៍',
            },
          },
        ],
        allowCustom: true,
        customPlaceholder: {
          en: 'Describe tasks you find exciting...',
          km: 'ពិពណ៌នាអំពីកិច្ចការដែលអ្នកចូលចិត្ត...',
        },
      },
      {
        id: 'q3_work_style',
        questionNumber: 3,
        title: {
          en: 'When working in a team project, which role suits your personality best?',
          km: 'នៅពេលធ្វើការងារគម្រោងជាក្រុម តើតួនាទីណាដែលស័ក្តិសមនឹងអ្នកបំផុត?',
        },
        options: [
          {
            id: 'opt1',
            text: {
              en: 'The Technical Builder (writing code, engineering systems, fixing errors)',
              km: 'អ្នកអនុវត្តបច្ចេកទេស (សរសេរកូដ បង្កើតប្រព័ន្ធ កែកំហុស)',
            },
          },
          {
            id: 'opt2',
            text: {
              en: 'The Creative Visionary (conceptual design, brand styling, UI/UX)',
              km: 'អ្នកច្នៃប្រឌិត (រចនាគំនិត បង្កើតរូបរាង និងបទពិសោធន៍)',
            },
          },
          {
            id: 'opt3',
            text: {
              en: 'The Team Leader / Strategist (planning, organizing, pitching ideas)',
              km: 'អ្នកដឹកនាំក្រុម / យុទ្ធសាស្ត្រ (រៀបចំផែនការ ដឹកនាំ ធ្វើបទបង្ហាញ)',
            },
          },
          {
            id: 'opt4',
            text: {
              en: 'The Analytical Researcher (checking accuracy, data, market statistics)',
              km: 'អ្នកវិភាគ និងស្រាវជ្រាវ (ពិនិត្យភាពត្រឹមត្រូវ ទិន្នន័យ ស្ថិតិ)',
            },
          },
          {
            id: 'opt5',
            text: {
              en: 'The Communicator (negotiating, counseling, public relations)',
              km: 'អ្នកទំនាក់ទំនង (ចរចា ពិគ្រោះយោបល់ ទំនាក់ទំនងសាធារណៈ)',
            },
          },
        ],
        allowCustom: true,
        customPlaceholder: {
          en: 'Other role or your preferred working style...',
          km: 'តួនាទីផ្សេងទៀត ឬរបៀបធ្វើការដែលអ្នកចូលចិត្ត...',
        },
      },
    ],
  },
  {
    id: 2,
    key: 'education_academics',
    title: {
      en: 'Section 2: High School Education & Academics',
      km: 'ផ្នែកទី២៖ ការសិក្សានៅវិទ្យាល័យ & កម្រិតវប្បធម៌',
    },
    description: {
      en: 'Your academic background, BacII exam stream, and favorite subjects in high school.',
      km: 'ប្រវត្តិសិក្សារបស់អ្នក ថ្នាក់វិទ្យាសាស្ត្រ/សង្គម និងមុខវិជ្ជាពូកែនៅវិទ្យាល័យ។',
    },
    questions: [
      {
        id: 'q4_highschool_track',
        questionNumber: 4,
        title: {
          en: 'What is your high school stream and BacII national exam status/grade?',
          km: 'តើអ្នករៀនថ្នាក់វិទ្យាសាស្ត្រ ឬសង្គម ហើយលទ្ធផលបាក់ឌុបរបស់អ្នកយ៉ាងណាដែរ?',
        },
        options: [
          {
            id: 'opt1',
            text: {
              en: 'Science Track (ថ្នាក់វិទ្យាសាស្ត្រ) — Grade A or B',
              km: 'ថ្នាក់វិទ្យាសាស្ត្រ — និទ្ទេស A ឬ B',
            },
          },
          {
            id: 'opt2',
            text: {
              en: 'Science Track (ថ្នាក់វិទ្យាសាស្ត្រ) — Grade C, D, or E',
              km: 'ថ្នាក់វិទ្យាសាស្ត្រ — និទ្ទេស C, D ឬ E',
            },
          },
          {
            id: 'opt3',
            text: {
              en: 'Social Track (ថ្នាក់សង្គម) — Grade A or B',
              km: 'ថ្នាក់សង្គម — និទ្ទេស A ឬ B',
            },
          },
          {
            id: 'opt4',
            text: {
              en: 'Social Track (ថ្នាក់សង្គម) — Grade C, D, or E',
              km: 'ថ្នាក់សង្គម — និទ្ទេស C, D ឬ E',
            },
          },
          {
            id: 'opt5',
            text: {
              en: 'Currently in Grade 11 or 12 preparing for BacII',
              km: 'បច្ចុប្បន្នកំពុងរៀនថ្នាក់ទី ១១ ឬ ១២ ត្រៀមប្រឡងបាក់ឌុប',
            },
          },
        ],
        allowCustom: true,
        customPlaceholder: {
          en: 'Provide specific GPA or exam year details...',
          km: 'បញ្ជាក់និទ្ទេស ឬឆ្នាំប្រឡងលម្អិត...',
        },
      },
      {
        id: 'q5_strongest_subjects',
        questionNumber: 5,
        title: {
          en: 'Which subjects did you find most engaging and achieved high scores in?',
          km: 'តើមុខវិជ្ជាណាខ្លះដែលអ្នកចូលចិត្តរៀន និងទទួលបានពិន្ទុខ្ពស់ជាងគេ?',
        },
        options: [
          {
            id: 'opt1',
            text: {
              en: 'Mathematics & Physics (គណិតវិទ្យា និងរូបវិទ្យា)',
              km: 'គណិតវិទ្យា និងរូបវិទ្យា',
            },
          },
          {
            id: 'opt2',
            text: {
              en: 'English & Foreign Languages (ភាសាអង់គ្លេស និងភាសាបរទេស)',
              km: 'ភាសាអង់គ្លេស និងភាសាបរទេស',
            },
          },
          {
            id: 'opt3',
            text: {
              en: 'Chemistry & Biology (គីមីវិទ្យា និងជីវវិទ្យា)',
              km: 'គីមីវិទ្យា និងជីវវិទ្យា',
            },
          },
          {
            id: 'opt4',
            text: {
              en: 'Khmer Literature, History & Morals (អក្សរសាស្ត្រខ្មែរ ប្រវត្តិវិទ្យា សីលធម៌)',
              km: 'អក្សរសាស្ត្រខ្មែរ ប្រវត្តិវិទ្យា និងសីលធម៌',
            },
          },
          {
            id: 'opt5',
            text: {
              en: 'Economics, Geography & Earth Science (សេដ្ឋកិច្ច ភូមិវិទ្យា ផែនដីវិទ្យា)',
              km: 'សេដ្ឋកិច្ច ភូមិវិទ្យា និងផែនដីវិទ្យា',
            },
          },
        ],
        allowCustom: true,
        customPlaceholder: {
          en: 'List any other favorite subjects...',
          km: 'បញ្ជាក់មុខវិជ្ជាផ្សេងទៀតដែលអ្នកពូកែ...',
        },
      },
      {
        id: 'q6_learning_preference',
        questionNumber: 6,
        title: {
          en: 'How do you absorb and master new, challenging knowledge best?',
          km: 'តើអ្នកយល់មេរៀនថ្មីៗបានល្អ និងលឿនបំផុតតាមរយៈវិធីណា?',
        },
        options: [
          {
            id: 'opt1',
            text: {
              en: 'Through practical lab work, coding exercises, and trial-and-error',
              km: 'ការអនុវត្តផ្ទាល់ក្នុងបន្ទប់ពិសោធន៍ សរសេរកូដ និងការអនុវត្តជាក់ស្តែង',
            },
          },
          {
            id: 'opt2',
            text: {
              en: 'Through reading textbooks, research papers, and theoretical foundations',
              km: 'ការអានសៀវភៅ ឯកសារស្រាវជ្រាវ និងការសិក្សាទ្រឹស្តីស៊ីជម្រៅ',
            },
          },
          {
            id: 'opt3',
            text: {
              en: 'Through team debates, peer discussions, and case study presentations',
              km: 'ការពិភាក្សាជាក្រុម ការជជែកដេញដោល និងការធ្វើបទបង្ហាញ',
            },
          },
          {
            id: 'opt4',
            text: {
              en: 'Through visual flowcharts, video explanations, and interactive demos',
              km: 'តាមរយៈគំនូសបំព្រួញ វីដេអូពន្យល់ និងការបង្ហាញរូបភាព',
            },
          },
        ],
        allowCustom: true,
        customPlaceholder: {
          en: 'Your unique learning habit or style...',
          km: 'ទម្លាប់ ឬវិធីសាស្ត្រសិក្សាផ្ទាល់ខ្លួនរបស់អ្នក...',
        },
      },
    ],
  },
  {
    id: 3,
    key: 'career_goals_logistics',
    title: {
      en: 'Section 3: Career Goals, Environment & Study Priorities',
      km: 'ផ្នែកទី៣៖ គោលដៅការងារ បរិយាកាស & អាទិភាពសិក្សា',
    },
    description: {
      en: 'Key factors needed for AI to match universities, job demand, and career paths in Cambodia.',
      km: 'ទិន្នន័យចាំបាច់សម្រាប់ AI វិភាគសាកលវិទ្យាល័យ តម្រូវការទីផ្សារការងារ និងឱកាសអាហារូបករណ៍។',
    },
    questions: [
      {
        id: 'q7_future_career',
        questionNumber: 7,
        title: {
          en: 'What primary career field or industry do you envision yourself working in?',
          km: 'តើវិស័យការងារ ឬអាជីពណាដែលអ្នកចង់ធ្វើបំផុតនាពេលអនាគត?',
        },
        options: [
          {
            id: 'opt1',
            text: {
              en: 'Software Engineering, AI, Cybersecurity, or Data Architecture',
              km: 'វិស្វកម្មសូហ្វវែរ បញ្ញាសិប្បនិម្មិត (AI) សន្តិសុខសាយប័រ ឬវិទ្យាសាស្ត្រទិន្នន័យ',
            },
          },
          {
            id: 'opt2',
            text: {
              en: 'Digital Business, Startup Founder, E-Commerce, or Marketing',
              km: 'ធុរកិច្ចឌីជីថល បង្កើតអាជីវកម្មថ្មី (Startup) ពាណិជ្ជកម្ម ឬទីផ្សារ',
            },
          },
          {
            id: 'opt3',
            text: {
              en: 'Medical Doctor, Pharmacist, Dentist, or Healthcare Specialist',
              km: 'វេជ្ជបណ្ឌិត ឱសថការី ទន្តបណ្ឌិត ឬអ្នកជំនាញសុខាភិបាល',
            },
          },
          {
            id: 'opt4',
            text: {
              en: 'Civil, Electrical, Mechanical, Telecom, or Mechatronics Engineering',
              km: 'វិស្វកម្មសំណង់ស៊ីវិល អគ្គិសនី មេកានិក ទូរគមនាគមន៍ ឬមេកាត្រូនិក',
            },
          },
          {
            id: 'opt5',
            text: {
              en: 'FinTech, Banking, Investment, Auditing, or Economic Policy',
              km: 'បច្ចេកវិទ្យាហិរញ្ញវត្ថុ (FinTech) ធនាគារ វិនិយោគ សវនកម្ម ឬសេដ្ឋកិច្ច',
            },
          },
          {
            id: 'opt6',
            text: {
              en: 'International Relations, Diplomacy, Commercial Law, or Journalism',
              km: 'ទំនាក់ទំនងអន្តរជាតិ ការទូត ច្បាប់ពាណិជ្ជកម្ម ឬសារព័ត៌មាន',
            },
          },
        ],
        allowCustom: true,
        customPlaceholder: {
          en: 'Specific dream job or career vision...',
          km: 'ការងារក្នុងក្តីស្រមៃ ឬគោលដៅជាក់លាក់...',
        },
      },
      {
        id: 'q8_work_environment',
        questionNumber: 8,
        title: {
          en: 'What type of working environment would give you the most fulfillment?',
          km: 'តើបរិយាកាសការងារបែបណាដែលធ្វើឱ្យអ្នកពេញចិត្ត និងបំពេញការងារបានល្អបំផុត?',
        },
        options: [
          {
            id: 'opt1',
            text: {
              en: 'Dynamic tech office or flexible remote work with modern digital tools',
              km: 'ការិយាល័យបច្ចេកវិទ្យាទំនើប ឬធ្វើការពីចម្ងាយ (Remote) ជាមួយឧបករណ៍ឌីជីថល',
            },
          },
          {
            id: 'opt2',
            text: {
              en: 'Structured corporate headquarters, government ministry, or enterprise',
              km: 'ក្រុមហ៊ុនសាជីវកម្មធំៗ ក្រសួងស្ថាប័នរដ្ឋ ឬអង្គការអន្តរជាតិ',
            },
          },
          {
            id: 'opt3',
            text: {
              en: 'Hospitals, diagnostic clinics, or research laboratories',
              km: 'មន្ទីរពេទ្យ គ្លីនិក ឬមន្ទីរពិសោធន៍វេជ្ជសាស្ត្រ',
            },
          },
          {
            id: 'opt4',
            text: {
              en: 'Active outdoor sites, construction infrastructure, or industrial facilities',
              km: 'ការដ្ឋានសំណង់ ទីវាល ឬរោងចក្រឧស្សាហកម្មជាក់ស្តែង',
            },
          },
          {
            id: 'opt5',
            text: {
              en: 'Creative studio, multimedia production house, or freelance agency',
              km: 'ស្ទូឌីយោច្នៃប្រឌិត ផលិតកម្មប្រព័ន្ធផ្សព្វផ្សាយ ឬទីភ្នាក់ងារឯករាជ្យ',
            },
          },
        ],
        allowCustom: true,
        customPlaceholder: {
          en: 'Describe your ideal workplace...',
          km: 'ពិពណ៌នាអំពីកន្លែងធ្វើការក្នុងក្តីស្រមៃ...',
        },
      },
      {
        id: 'q9_university_priority',
        questionNumber: 9,
        title: {
          en: 'What is your highest priority when choosing an institution in Cambodia?',
          km: 'តើអ្វីជាអាទិភាពខ្ពស់បំផុតរបស់អ្នកក្នុងការជ្រើសរើសគ្រឹះស្ថានឧត្តមសិក្សា?',
        },
        options: [
          {
            id: 'opt1',
            text: {
              en: 'Full/Partial Scholarship opportunities or affordable tuition fees',
              km: 'ឱកាសទទួលបានអាហារូបករណ៍ ១០០% / ៥០% ឬតម្លៃសិក្សាសមរម្យ',
            },
          },
          {
            id: 'opt2',
            text: {
              en: 'Top engineering/technology reputation with state-of-the-art labs (e.g. CADT, ITC)',
              km: 'កិត្តិនាមល្បីខាងវិស្វកម្ម/បច្ចេកវិទ្យា និងមានបន្ទប់កុំព្យូទ័រទំនើប (ដូចជា CADT, ITC)',
            },
          },
          {
            id: 'opt3',
            text: {
              en: 'International standard English-medium curriculum (e.g. Paragon, AUPP)',
              km: 'កម្មវិធីសិក្សាជាភាសាអង់គ្លេសតាមស្តង់ដារអន្តរជាតិ (ដូចជា Paragon, AUPP)',
            },
          },
          {
            id: 'opt4',
            text: {
              en: 'Strong alumni network and direct internship/job placements (e.g. RUPP, NUM, RULE)',
              km: 'បណ្តាញអតីតនិស្សិតរឹងមាំ និងមានឱកាសការងារ/កម្មសិក្សាខ្ពស់ (ដូចជា RUPP, NUM, RULE)',
            },
            },
          {
            id: 'opt5',
            text: {
              en: 'Geographic location in Phnom Penh with flexible shift schedules (morning/evening)',
              km: 'ទីតាំងងាយស្រួលនៅភ្នំពេញ និងមានវេនសិក្សាបត់បែន (ព្រឹក/ល្ងាច/ចុងសប្តាហ៍)',
            },
          },
        ],
        allowCustom: true,
        customPlaceholder: {
          en: 'Any budget limits, preferred provinces, or other preferences...',
          km: 'កម្រិតថវិកា ខេត្តដែលចង់រៀន ឬចំណង់ចំណូលចិត្តផ្សេងៗ...',
        },
      },
    ],
  },
];

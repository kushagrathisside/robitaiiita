export const programs = [
  {
    id: "prog001",
    name: "Integrated M.Tech",
    duration: "5 Years",
    intake: 20,
    admissionRoute: "JEE Main",
    description:
      "A five-year integrated program combining undergraduate and postgraduate education in Robotics and Machine Intelligence. Students build a strong foundation in mathematics, programming, and engineering before specializing in robotics systems, AI, and machine learning.",
    seatMatrix: [
      { category: "General", seats: 10 },
      { category: "OBC-NCL", seats: 5 },
      { category: "SC", seats: 3 },
      { category: "ST", seats: 1 },
      { category: "EWS", seats: 1 },
    ],
    highlights: [
      "Comprehensive foundation in engineering and computer science",
      "Specialization in robotics from third year",
      "Project-based learning with industry exposure",
      "Option to pursue research thesis in final year",
    ],
  },
  {
    id: "prog002",
    name: "M.Tech (Robotics and Machine Intelligence)",
    duration: "2 Years",
    intake: 25,
    admissionRoute: "CCMT / GATE",
    description:
      "A two-year postgraduate program designed to produce research-oriented engineers with deep expertise in robotics, machine learning, and intelligent systems. Students join a Research Group under CIR and contribute to ongoing research projects.",
    seatMatrix: [
      { category: "General", seats: 12 },
      { category: "OBC-NCL", seats: 7 },
      { category: "SC", seats: 4 },
      { category: "ST", seats: 2 },
    ],
    highlights: [
      "Research Group membership from day one",
      "Thesis-based program with strong publication orientation",
      "Access to state-of-the-art CIR laboratory equipment",
      "Collaboration with visiting researchers and industry partners",
    ],
  },
  {
    id: "prog003",
    name: "Dual Degree (B.Tech + M.Tech)",
    duration: "5 Years",
    intake: 15,
    admissionRoute: "JEE Advanced / JEE Main",
    description:
      "A dual degree program where students pursue a B.Tech in Information Technology alongside an M.Tech specialization in Robotics and Machine Intelligence, concluding with a research thesis.",
    seatMatrix: [
      { category: "General", seats: 7 },
      { category: "OBC-NCL", seats: 4 },
      { category: "SC", seats: 2 },
      { category: "ST", seats: 1 },
      { category: "EWS", seats: 1 },
    ],
    highlights: [
      "Dual degree awarded on completion",
      "Robotics specialization electives from third year",
      "Final year dedicated to research thesis under CIR supervision",
    ],
  },
  {
    id: "prog004",
    name: "Ph.D.",
    duration: "3–5 Years",
    intake: 8,
    admissionRoute: "DASA / Direct IIIT-A Admission",
    description:
      "A research doctorate program at CIR for students pursuing original contributions to robotics and machine intelligence. Ph.D. scholars are integrated into research groups and work closely with faculty advisors on nationally and internationally funded projects.",
    seatMatrix: [
      { category: "General / GATE Qualified", seats: 5 },
      { category: "Sponsored / Industry", seats: 2 },
      { category: "Part-Time (Institute Staff)", seats: 1 },
    ],
    highlights: [
      "DST, DRDO, and SERB funded projects available",
      "Teaching assistantship with stipend",
      "International conference travel support",
      "Co-advising opportunities with visiting faculty",
    ],
  },
];

export const academicCalendar = {
  pdfUrl: null,
  holidayListUrl: null,
  currentAcademicYear: "2024-25",
};

export default programs;

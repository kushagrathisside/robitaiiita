export const navLinks = [
  { label: "Academics", path: "/academics" },
  { label: "Workshop", path: "https://cir.iiita.ac.in/", external: true },
  {
    label: "Members",
    dropdown: [
      { label: "Mentors", path: "/members/mentors" },
      { label: "Students", path: "/members/students" },
    ],
  },
  { label: "Research", path: "/research" },
  { label: "Research Groups", path: "/research-groups", isNew: true },
  {
    label: "Robita",
    dropdown: [
      { label: "About Robita Society", path: "/robita/about" },
      { label: "Society Activities", path: "/robita/activities" },
      { label: "Management Committee", path: "/robita/committee" },
      { label: "Elections", path: "/elections" },
      { label: "Code of Conduct", path: "/conduct" },
    ],
  },
  { label: "Gallery", path: "/gallery" },
  { label: "Recent News", path: "/news" },
  { label: "Contact Us", path: "/contact" },
];

export default navLinks;

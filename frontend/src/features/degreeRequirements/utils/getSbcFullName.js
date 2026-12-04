const sbcToFullNameMap = {
  ARTS: "Explore and Understand the Fine and Performing Arts",
  GLO: "Engage Global Issues",
  HUM: "Address Problems Using Crit Analysis/Methods",
  LANG: "Communicate in a Human Language Other Than English",
  QPS: "Master Quantitative Problem Solving",
  SBS: "Understand/Observe/Analyze Hum Bvr/Struct Society",
  SNW: "Study the Natural World",
  TECH: "Understand Technology",
  USA: "Understand Political/Economic/Social/Cultural Hist of U.S.",
  WRT: "Write Effectively in English",
  STAS: "Understand the Relationship btwn Sci/Tech & Arts/Hum/SS",
  "EXP+": "Experiential Learning",
  "HFA+": "Humanities and Fine Arts",
  "SBS+": "Social and Behavioral Sciences",
  "STEM+": "Science, Technology, Engineering, and Mathematics",
  CER: "Practice and Respect Critical and Ethical Reasoning",
  DIV: "Respect Diversity and Foster Inclusiveness",
  ESI: "Evaluate and Synthesize Researched Information",
  SPK: "Speak Effectively Before an Audience",
  WRTD: "Write Effectively within One's Discipline",
};

export const getSbcFullName = (sbc) => sbcToFullNameMap[sbc];

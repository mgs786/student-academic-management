import StaticProgramList from "../StaticProgramList";

export default function DeclaredProgramsHeader({ majors, minors }) {
  return (
    <div className="mr-3 grid grid-cols-2 items-start gap-5 text-sm">
      <div>
        <div className="font-bold">Declared Majors</div>
        <StaticProgramList type="major" programs={majors} />
      </div>
      <div>
        <div className="font-bold">Declared Minors</div>
        <StaticProgramList type="minor" programs={minors} />
      </div>
    </div>
  );
}

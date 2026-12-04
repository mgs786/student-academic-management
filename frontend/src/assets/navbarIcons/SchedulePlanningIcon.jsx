function SchedulePlanningIcon({ width = "18", height = "18", color = "white" }) {
  return (
    <div>
      <svg
        width={width}
        height={height}
        viewBox="0 0 25 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <mask
          id="mask0_811_419"
          style={{ maskType: "luminance" }}
          maskUnits="userSpaceOnUse"
          x="0"
          y="2"
          width="22"
          height="19"
        >
          <path
            d="M20 5H2C1.44772 5 1 5.44772 1 6V19C1 19.5523 1.44772 20 2 20H20C20.5523 20 21 19.5523 21 19V6C21 5.44772 20.5523 5 20 5Z"
            fill="white"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M6 3V7" stroke="white" strokeWidth="2" strokeLinecap="round" />
          <path d="M11.5 11.5H6M16 15.5H6" stroke="black" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 3V7" stroke="white" strokeWidth="2" strokeLinecap="round" />
        </mask>
        <g mask="url(#mask0_811_419)">
          <path d="M-1 0H23V24H-1V0Z" fill={color} />
        </g>
      </svg>
    </div>
  );
}

export default SchedulePlanningIcon;

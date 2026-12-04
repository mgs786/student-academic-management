function EnrollmentIcon({ width = "18", height = "18", color = "white" }) {
  return (
    <div>
      <svg
        width={width}
        height={height}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <mask
          id="mask0_811_408"
          style={{ maskType: "luminance" }}
          maskUnits="userSpaceOnUse"
          x="1"
          y="1"
          width="22"
          height="22"
        >
          <path
            d="M2 16.5C2 16.2348 2.10536 15.9804 2.29289 15.7929C2.48043 15.6054 2.73478 15.5 3 15.5H6V12L12 8L18 12V15.5H21C21.2652 15.5 21.5196 15.6054 21.7071 15.7929C21.8946 15.9804 22 16.2348 22 16.5V21C22 21.2652 21.8946 21.5196 21.7071 21.7071C21.5196 21.8946 21.2652 22 21 22H2V16.5Z"
            fill="white"
            stroke="white"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M12 3V8" stroke="white" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M18 5.99998V2.99998C18 2.99998 17.25 4.49998 15 2.99998C12.75 1.49998 12 2.99998 12 2.99998V5.99998C12 5.99998 12.75 4.49998 15 5.99998C17.25 7.49998 18 5.99998 18 5.99998Z"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14 22V15.5H10V22"
            stroke="black"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9 22H15"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </mask>
        <g mask="url(#mask0_811_408)">
          <path d="M0 0H24V24H0V0Z" fill={color} />
        </g>
      </svg>
    </div>
  );
}

export default EnrollmentIcon;

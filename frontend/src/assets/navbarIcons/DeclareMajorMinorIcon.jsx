function DeclareMajorMinorIcon({ width = "18", height = "18", color = "white" }) {
  return (
    <div>
      <svg
        width={width}
        height={height}
        viewBox="0 0 29 29"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M14.5 2.41663L0 10.875L14.5 19.3333L26.5833 12.2851V21.1458H29V10.875L14.5 2.41663ZM4.83213 16.3004V21.75C5.957 23.2514 7.41634 24.4699 9.09432 25.3089C10.7723 26.1479 12.6227 26.5842 14.4988 26.5833C16.375 26.5844 18.2257 26.1482 19.9039 25.3092C21.5821 24.4702 23.0417 23.2515 24.1667 21.75V16.3016L14.5 21.9409L4.83213 16.3004Z"
          fill={color}
        />
      </svg>
    </div>
  );
}

export default DeclareMajorMinorIcon;

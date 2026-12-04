function AddFileIcon({ width = "63", height = "63", color = "black" }) {
  return (
    <div>
      <svg
        width={width}
        height={height}
        viewBox="0 0 84 84"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M49 7H21C19.1435 7 17.363 7.7375 16.0503 9.05025C14.7375 10.363 14 12.1435 14 14V70C14 71.8565 14.7375 73.637 16.0503 74.9497C17.363 76.2625 19.1435 77 21 77H63C64.8565 77 66.637 76.2625 67.9497 74.9497C69.2625 73.637 70 71.8565 70 70V28M49 7L70 28M49 7V28H70M42 63V42M31.5 52.5H52.5"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export default AddFileIcon;

function DashboardIcon({ width = "18", height = "18", color = "white" }) {
  return (
    <div>
      <svg
        width={width}
        height={height}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect width="10.3448" height="10.3448" fill={color} />
        <rect x="13.6552" y="13.6552" width="10.3448" height="10.3448" fill={color} />
        <rect y="13.6552" width="10.3448" height="10.3448" fill={color} />
        <rect x="13.6552" width="10.3448" height="10.3448" fill={color} />
      </svg>
    </div>
  );
}

export default DashboardIcon;

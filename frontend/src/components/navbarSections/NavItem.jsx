import { useNavigate, useLocation } from "react-router-dom";

export default function NavItem({ pathPrefix, path, section, icon: Icon, iconClassName = "" }) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div
      className={`mb-2.5 w-[205px] ${location.pathname.startsWith(pathPrefix) && "bg-white text-[#6b000d] outline"}`}
    >
      <div
        className="flex h-[53px] w-[170px] cursor-pointer items-center space-x-4 pl-6"
        onClick={() => navigate(path)}
      >
        {Icon && (
          <Icon
            className={iconClassName}
            color={location.pathname.startsWith(pathPrefix) ? "#6B000D" : "white"}
          />
        )}
        <h2>{section}</h2>
      </div>
    </div>
  );
}

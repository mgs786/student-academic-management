import Tab from "../../../components/Tab";
import { useParams } from "react-router-dom";
import ClassSearchPage from "../../classSearch/pages/ClassSearchPage";
import CourseCatalogPage from "../../courseCatalog/pages/CourseCatalogPage";
import ShoppingCart from "../components/ShoppingCart";
import { Outlet } from "react-router-dom";

export default function EnrollmentPage() {
  const { tab } = useParams();

  const activeTabRoute = tab || "enrollment";
  const activeTab = activeTabRoute
    .split("-")
    .map((word) => word.toUpperCase())
    .join(" ");

  return (
    <div className="relative w-full">
      <div className="mr-8 ml-15 flex h-full flex-col">
        <div className="mt-10 mb-6 flex border-b text-[12px]">
          <Tab route="/enrollment" activeTab={activeTab}>
            ENROLLMENT
          </Tab>
          <Tab route="/enrollment/course-catalog" activeTab={activeTab}>
            COURSE CATALOG
          </Tab>
          <Tab route="/enrollment/class-search" activeTab={activeTab}>
            CLASS SEARCH
          </Tab>
          <Tab route="/enrollment/shopping-cart" activeTab={activeTab}>
            SHOPPING CART
          </Tab>
        </div>

        <div className="overflow-y-auto">
          {activeTab === "ENROLLMENT" && <Outlet />}
          {activeTab === "COURSE CATALOG" && <CourseCatalogPage />}
          {activeTab === "CLASS SEARCH" && <ClassSearchPage />}
          {activeTab === "SHOPPING CART" && <ShoppingCart />}
        </div>
      </div>
    </div>
  );
}

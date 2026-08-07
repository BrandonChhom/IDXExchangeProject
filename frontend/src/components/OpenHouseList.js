// idx-internship/frontend/src/components/OpenHouseList.js

import { formatOpenHouseDate, formatOpenHouseTime } from "../utils/formatters";
import { parseOpenHouseRemarks } from "../utils/parseOpenHouseRemarks";
import "./OpenHouseList.css";

// presentation-only: PropertyDetailPage owns the loading/error states for
// the fetch itself, this just renders whatever (possibly empty) array it's
// handed
function OpenHouseList({ openHouses }) {
  if (openHouses.length === 0) {
    return <p className="open-house-list__empty">No open houses scheduled</p>;
  }

  return (
    <ul className="open-house-list">
      {openHouses.map((openHouse) => {
        const remarks = parseOpenHouseRemarks(openHouse.all_data);

        return (
          <li className="open-house-list__item" key={openHouse.id}>
            <p className="open-house-list__date">
              {formatOpenHouseDate(openHouse.OpenHouseDate) || "Date unavailable"}
            </p>
            <p className="open-house-list__time">
              {formatOpenHouseTime(openHouse.OH_StartTime) || "?"}
              {" – "}
              {formatOpenHouseTime(openHouse.OH_EndTime) || "?"}
            </p>
            {remarks && <p className="open-house-list__remarks">{remarks}</p>}
          </li>
        );
      })}
    </ul>
  );
}

export default OpenHouseList;

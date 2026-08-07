// idx-internship/frontend/src/components/OpenHouseList.test.js

import { render, screen } from "@testing-library/react";
import OpenHouseList from "./OpenHouseList";

describe("OpenHouseList", () => {
  test('shows "No open houses scheduled" for an empty array', () => {
    render(<OpenHouseList openHouses={[]} />);

    expect(screen.getByText("No open houses scheduled")).toBeInTheDocument();
  });

  test("renders formatted date, time, and remarks for each open house", () => {
    render(
      <OpenHouseList
        openHouses={[
          {
            id: 1,
            OpenHouseDate: "2026-06-20T07:00:00.000Z",
            OH_StartTime: "14:00:00",
            OH_EndTime: "16:00:00",
            all_data: JSON.stringify({ OpenHouseRemarks: "Bring your buyers!" }),
          },
        ]}
      />,
    );

    expect(screen.getByText("Saturday, June 20, 2026")).toBeInTheDocument();
    expect(screen.getByText("2:00 PM – 4:00 PM")).toBeInTheDocument();
    expect(screen.getByText("Bring your buyers!")).toBeInTheDocument();
  });

  test("omits the remarks paragraph entirely when there are none", () => {
    const { container } = render(
      <OpenHouseList
        openHouses={[
          {
            id: 1,
            OpenHouseDate: "2026-06-20T07:00:00.000Z",
            OH_StartTime: "14:00:00",
            OH_EndTime: "16:00:00",
            all_data: JSON.stringify({ OpenHouseRemarks: null }),
          },
        ]}
      />,
    );

    expect(container.querySelector(".open-house-list__remarks")).toBeNull();
  });

  test("renders multiple open houses independently", () => {
    render(
      <OpenHouseList
        openHouses={[
          {
            id: 1,
            OpenHouseDate: "2026-06-20T07:00:00.000Z",
            OH_StartTime: "14:00:00",
            OH_EndTime: "16:00:00",
            all_data: "{}",
          },
          {
            id: 2,
            OpenHouseDate: "2026-06-21T07:00:00.000Z",
            OH_StartTime: "10:00:00",
            OH_EndTime: "12:00:00",
            all_data: "{}",
          },
        ]}
      />,
    );

    expect(screen.getByText("Saturday, June 20, 2026")).toBeInTheDocument();
    expect(screen.getByText("Sunday, June 21, 2026")).toBeInTheDocument();
  });
});

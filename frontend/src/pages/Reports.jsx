import { useState } from "react";
import { useReports } from "../context/ReportContext";

import Upload from "./Upload";
import ManageReports from "./ManageReports";

function Reports() {
  const [refreshKey, setRefreshKey] = useState(0);

  const { refreshReports } = useReports();

  function handleUploadSuccess() {
    // Refresh the list displayed on My Reports
    setRefreshKey((previous) => previous + 1);

    // Refresh the global report selector
    refreshReports();
  }

  return (
    <div>
      <h1>My Football Manager Reports</h1>

      <section>
        <h2>Upload New Report</h2>

        <Upload onUploadSuccess={handleUploadSuccess} />
      </section>

      <hr />

      <section>
        <h2>Uploaded Reports</h2>

        <ManageReports
          key={refreshKey}
          onReportsChanged={refreshReports}
        />
      </section>
    </div>
  );
}

export default Reports;
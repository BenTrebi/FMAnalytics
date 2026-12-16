import { useState } from "react";

import Upload from "./Upload";
import ManageReports from "./ManageReports";

function Reports() {
  const [refreshKey, setRefreshKey] = useState(0);

  function handleUploadSuccess() {
    setRefreshKey((previous) => previous + 1);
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

        <ManageReports key={refreshKey} />
      </section>
    </div>
  );
}

export default Reports;
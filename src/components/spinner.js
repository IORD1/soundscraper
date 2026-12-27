import React from "react";
import { Spinner as AstryxSpinner } from '@astryxdesign/core/Spinner';
import "./spinner.css";

// The frosted box over the card while a playlist is being fetched.
export default function Spinner() {
  return (
    <div className="spinner-container">
      <AstryxSpinner size="xl" shade="onMedia" label="Fetching playlist" />
    </div>
  );
}

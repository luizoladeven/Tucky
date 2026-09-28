import React from "react";
import {
  WorkflowShareIllustration,
  WorkflowOrganizeIllustration,
  WorkflowSearchIllustration,
  PainScatteredIllustration,
  SolutionLibraryIllustration,
  HeroDesktopIllustration,
  ProofBulkIllustration,
} from "./LandingIllustrations";

export function PainMock() {
  return <PainScatteredIllustration />;
}

export function ShareMock() {
  return <WorkflowShareIllustration />;
}

export function OrganizeMock() {
  return <WorkflowOrganizeIllustration />;
}

export function SearchMock() {
  return <WorkflowSearchIllustration />;
}

export {
  WorkflowShareIllustration,
  WorkflowOrganizeIllustration,
  WorkflowSearchIllustration,
  PainScatteredIllustration,
  SolutionLibraryIllustration,
  HeroDesktopIllustration,
  ProofBulkIllustration,
};

export const STEP_MOCKS = [ShareMock, OrganizeMock, SearchMock];

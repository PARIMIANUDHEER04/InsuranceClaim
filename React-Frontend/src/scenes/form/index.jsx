import React, { useState } from "react";
import {
  Box, Button, TextField, useMediaQuery, List, ListItem, ListItemText,
  Dialog, DialogTitle, DialogContent, DialogActions, Typography, Card, CardContent
} from "@mui/material";
import { styled } from "@mui/material/styles";
import { Formik } from "formik";
import * as yup from "yup";
import axios from "axios";

const initialValues = {
  empid: "",
  policyNumber: "",
  claimAmount: "",
  dateOfIncident: "",
  incidentDescription: "",
  contactNumber: "",
  address: "",
  doctorEmail: "",
  doctorName: "",
  proofFile: null,
};

const VisuallyHiddenInput = styled("input")({
  clip: "rect(0 0 0 0)",
  clipPath: "inset(50%)",
  height: 1,
  overflow: "hidden",
  position: "absolute",
  bottom: 0,
  left: 0,
  whiteSpace: "nowrap",
  width: 1,
});

const phoneRegExp = /^[0-9]{10}$/;

const claimSchema = yup.object().shape({
  empid: yup.string().trim().required("Employee ID is required"),
  policyNumber: yup.string().trim().required("Policy Number is required"),
  claimAmount: yup
    .number()
    .typeError("Claim Amount must be a number")
    .positive("Claim Amount must be greater than 0")
    .required("Claim Amount is required"),
  dateOfIncident: yup.string().required("Date of Incident is required"),
  incidentDescription: yup.string().trim().required("Incident Description is required"),
  contactNumber: yup
    .string()
    .matches(phoneRegExp, "Phone number must be 10 digits")
    .required("Contact Number is required"),
  address: yup.string().trim().required("Address is required"),
  doctorEmail: yup.string().email("Invalid email").required("Doctor Email is required"),
  doctorName: yup.string().trim().required("Doctor Name is required"),
  proofFile: yup
    .mixed()
    .nullable()
    .required("You need to provide a PDF file")
    .test("fileType", "Only PDF files are allowed", (value) =>
      Boolean(value && value.type === "application/pdf")
    ),
});

const ClaimForm = () => {
  const isNonMobile = useMediaQuery("(min-width:600px)");
  const [open, setOpen] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState(null);

  const handleFormSubmit = async (values, actions) => {
    try {
      const formData = new FormData();
      formData.append("empid", values.empid.trim());
      formData.append("policyNumber", values.policyNumber.trim());
      formData.append("claimAmount", String(values.claimAmount));
      formData.append("dateOfIncident", values.dateOfIncident);
      formData.append("incidentDescription", values.incidentDescription.trim());
      formData.append("contactNumber", values.contactNumber.trim());
      formData.append("address", values.address.trim());
      formData.append("doctorEmail", values.doctorEmail.trim());
      formData.append("doctorName", values.doctorName.trim());
      if (values.proofFile) {
        formData.append("file", values.proofFile);
      }

      const response = await axios.post(
        "http://localhost:8083/api/claim-form/submit",
        formData
      );

      if (response.status === 200 || response.status === 201) {
        alert("Claim submitted successfully!");
        actions.resetForm({ values: initialValues });
      } else {
        alert("Submission failed!");
      }
    } catch (error) {
      console.error("Submit error:", error.response?.data || error.message);
      alert(error.response?.data?.message || "Submission failed! Check console/Network tab.");
    } finally {
      actions.setSubmitting(false);
    }
  };

  const claimSamples = [
    { policyNumber: "5001", claimAmount: "2000", dateOfIncident: "2024-02-01" },
    { policyNumber: "5002", claimAmount: "3500", dateOfIncident: "2024-01-15" },
    { policyNumber: "5003", claimAmount: "5000", dateOfIncident: "2024-01-30" },
  ];

  return (
    <Box m="20px">
      <Box display="flex" gap="20px" mb="20px">
        {claimSamples.map((claim, index) => (
          <Card
            key={index}
            onClick={() => { setSelectedClaim(claim); setOpen(true); }}
            sx={{ cursor: "pointer", p: 2, width: "30%", textAlign: "center" }}
          >
            <CardContent>
              <Typography variant="h6">Claim {index + 1}</Typography>
              <Typography>Policy: {claim.policyNumber}</Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogTitle>Claim Details</DialogTitle>
        <DialogContent>
          {selectedClaim &&
            Object.entries(selectedClaim).map(([key, value]) => (
              <Typography key={key}><strong>{key}:</strong> {value}</Typography>
            ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Formik
        onSubmit={handleFormSubmit}
        initialValues={initialValues}
        validationSchema={claimSchema}
      >
        {({ values, errors, touched, isSubmitting, handleBlur, handleChange, handleSubmit, setFieldValue }) => (
          <form onSubmit={handleSubmit} noValidate>
            <Box
              display="grid"
              gap="20px"
              gridTemplateColumns="repeat(4, minmax(0, 1fr))"
              sx={{ "& > div": { gridColumn: isNonMobile ? undefined : "span 4" } }}
            >
              {Object.keys(initialValues).map(
                (key) =>
                  key !== "proofFile" && (
                    <TextField
                      key={key}
                      fullWidth
                      variant="filled"
                      type={key === "dateOfIncident" ? "date" : key === "claimAmount" ? "number" : "text"}
                      InputLabelProps={key === "dateOfIncident" ? { shrink: true } : undefined}
                      label={key}
                      onBlur={handleBlur}
                      onChange={handleChange}
                      value={values[key]}
                      name={key}
                      error={Boolean(touched[key] && errors[key])}
                      helperText={touched[key] && errors[key]}
                      sx={{ gridColumn: "span 4" }}
                    />
                  )
              )}
            </Box>

            <Box mt="16px">
              <Button component="label" variant="contained">
                Upload Proof File
                <VisuallyHiddenInput
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const file = e.currentTarget.files?.[0] || null;
                    setFieldValue("proofFile", file);
                    e.currentTarget.value = "";
                  }}
                />
              </Button>
              {touched.proofFile && errors.proofFile && (
                <Typography color="error" variant="caption" display="block" mt="6px">
                  {errors.proofFile}
                </Typography>
              )}
            </Box>

            <List>
              {values.proofFile ? (
                <ListItem>
                  <ListItemText primary={values.proofFile.name} />
                </ListItem>
              ) : (
                <ListItem>
                  <ListItemText primary="No file uploaded" />
                </ListItem>
              )}
            </List>

            <Box display="flex" justifyContent="end" mt="20px">
              <Button type="submit" color="secondary" variant="contained" disabled={isSubmitting}>
                {isSubmitting ? "Submitting..." : "Submit Claim"}
              </Button>
            </Box>
          </form>
        )}
      </Formik>
    </Box>
  );
};

export default ClaimForm;
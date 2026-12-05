export interface ApplicantPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  full_name: string;
  email: string;
  phone: string;
  pan_id_number: string;
  requested_amount: number;
  tenure_months: number;
  loan_purpose: string;
  raw_documents_text: string;
}

export const APPLICANT_PRESETS: ApplicantPreset[] = [
  {
    id: "ideal-salaried",
    label: "Ideal Salaried Applicant",
    badge: "Low Risk · Auto-Pass KYC",
    description: "Complete PAN, payslips, and bank statement with strong income and low EMI burden.",
    full_name: "Ananya Deshmukh",
    email: "ananya.deshmukh@example.in",
    phone: "+91 98450 11223",
    pan_id_number: "ABCDE1234F",
    requested_amount: 500000,
    tenure_months: 36,
    loan_purpose: "Home Renovation",
    raw_documents_text: `--- DOCUMENT 1: GOVERNMENT ID (PAN CARD) ---
Income Tax Department, Govt. of India
Name: Ananya Deshmukh
Permanent Account Number (PAN): ABCDE1234F
Date of Birth: 14/08/1994
Status: Verified Individual

--- DOCUMENT 2: SALARY SLIP (LAST 3 MONTHS) ---
Employer: Infosys Technologies Ltd. (Bengaluru)
Employee ID: INF-88412 | Designation: Senior Systems Engineer
Gross Monthly Salary: INR 1,35,000
Net Monthly Take-Home Income: ₹1,18,000
Existing Salary Deductions / EMI: ₹12,000 (Two-Wheeler & Consumer Durable EMI)

--- DOCUMENT 3: BANK STATEMENT SUMMARY (HDFC BANK) ---
Account Holder: Ananya Deshmukh | Account: XXXX-XXXX-7741
Statement Period: 6 Months Ending Nov 2026
Average Monthly Balance: ₹2,45,000
Salary Credits: Consistent ₹1,18,000/month on 1st of every month
Cheque Bounces / Overdrafts: 0`,
  },
  {
    id: "missing-salary-slip",
    label: "Missing Salary Slip Applicant",
    badge: "Incomplete KYC · Fast Route",
    description: "Has PAN card and bank snippet, but omits salary slip / verifiable monthly income proof.",
    full_name: "Karan Malhotra",
    email: "karan.malhotra@example.in",
    phone: "+91 98111 44556",
    pan_id_number: "KLMNO5678P",
    requested_amount: 350000,
    tenure_months: 24,
    loan_purpose: "Medical Emergency",
    raw_documents_text: `--- DOCUMENT 1: GOVERNMENT ID (PAN CARD) ---
Name: Karan Malhotra
PAN Number: KLMNO5678P
Address: Sector 18, Noida, UP

--- DOCUMENT 2: BANK STATEMENT SUMMARY ---
Bank: ICICI Bank | Account: XXXX-XXXX-3309
Closing Balance: ₹38,400
Note: No formal salary slip or employer letter attached. Freelance receipts irregular.`,
  },
  {
    id: "high-dti",
    label: "High Debt-to-Income Applicant",
    badge: "High Risk Flag · Underwriter Alert",
    description: "Complete KYC docs, but heavy existing EMIs, high loan ask, and weak credit profile.",
    full_name: "Vikramaditya Joshi",
    email: "vikram.joshi@example.in",
    phone: "+91 97654 99887",
    pan_id_number: "PQRSX9012Z",
    requested_amount: 1800000,
    tenure_months: 24,
    loan_purpose: "Business Expansion & Debt Consolidation",
    raw_documents_text: `--- DOCUMENT 1: PAN & AADHAAR VERIFICATION ---
Name: Vikramaditya Joshi
PAN: PQRSX9012Z
DOB: 22/03/1988

--- DOCUMENT 2: SALARY SLIP ---
Employer: Apex Retail Logistics Pvt Ltd
Monthly Net Income: ₹62,000
Existing Monthly EMI Obligations: ₹34,500 (Personal Loan ₹19,500 + Auto Loan ₹15,000)

--- DOCUMENT 3: BANK STATEMENT SUMMARY (AXIS BANK) ---
Account Holder: Vikramaditya Joshi | Account: XXXX-XXXX-9021
6-Month Bank Statement Attached: Yes
Average Balance: ₹14,200
Note: 2 ECS bounce charges observed in Q3 due to insufficient funds.`,
  },
];

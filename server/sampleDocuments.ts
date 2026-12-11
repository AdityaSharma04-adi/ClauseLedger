import type { BenchmarkQuestion, DocumentPage, SampleQuestionChip } from '../src/types.ts';

export interface PreloadedDocumentDefinition {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  pages: DocumentPage[];
  sampleQuestions: SampleQuestionChip[];
  benchmark: BenchmarkQuestion[];
}

export const PRELOADED_DOCUMENTS: PreloadedDocumentDefinition[] = [
  {
    id: 'employee-handbook-2026',
    title: 'Employee Handbook (2026 Edition)',
    subtitle: 'Meridian Technologies, Inc. · Effective Jan 1, 2026',
    category: 'HR Policy',
    sampleQuestions: [
      { text: 'How many days of paid leave do new hires get?', type: 'answerable' },
      { text: 'What is the remote work equipment stipend?', type: 'answerable' },
      { text: 'How many weeks of paid parental leave are offered?', type: 'answerable' },
      { text: "What is the CEO's annual salary?", type: 'out_of_scope' },
      { text: 'Does the company provide a cryptocurrency bonus?', type: 'out_of_scope' },
    ],
    pages: [
      {
        pageNumber: 1,
        sectionTitle: 'Section 1: Welcome & Company Mission',
        content: `MERIDIAN TECHNOLOGIES, INC. — EMPLOYEE HANDBOOK (2026 EDITION)
Effective Date: January 1, 2026 | Document Control: HR-POL-2026-v4

1.1 Welcome to Meridian Technologies
Welcome to Meridian Technologies, Inc. ("Meridian" or the "Company"). This Employee Handbook summarizes our workplace policies, employee benefits, ethical standards, and operational procedures for all United States employees. Please read this document carefully and retain a copy for reference throughout your employment.

1.2 Mission and Operating Principles
Meridian builds resilient enterprise data infrastructure and compliance software for regulated industries. Our work is guided by four operating principles:
(a) Accountability to Evidence: Decisions and commitments are grounded in verifiable facts.
(b) Customer Confidentiality: Client trust depends on strict safeguarding of sensitive data.
(c) Inclusive Collaboration: Every team member deserves respect, fairness, and transparent feedback.
(d) Sustainable Craft: Long-term reliability outweighs short-term shortcuts.

1.3 Handbook Scope and Revisions
This handbook supersedes all prior editions and verbal understandings. Except for the at-will employment policy and arbitration provisions where applicable, Meridian reserves the right to modify, revoke, or update policies at its discretion with at least 14 calendar days of written notice via the internal People Portal.`,
      },
      {
        pageNumber: 2,
        sectionTitle: 'Section 2: Employment Classification & Equal Opportunity',
        content: `2.1 At-Will Employment
Employment with Meridian Technologies is voluntarily entered into on an at-will basis. Either the employee or the Company may terminate the employment relationship at any time, with or without cause or advance notice, subject to applicable federal, state, and local law. No manager or representative other than the Chief Executive Officer or Chief People Officer has authority to enter into an agreement altering at-will status, and any such agreement must be in writing and signed by both parties.

2.2 Employment Classifications
- Regular Full-Time Employees: Scheduled to work at least 30 hours per week on an ongoing basis and eligible for the complete Company benefits package.
- Regular Part-Time Employees: Scheduled to work fewer than 30 hours per week. Part-time employees working at least 20 hours per week accrue pro-rated paid time off and sick leave.
- Exempt vs. Non-Exempt Status: Classified under the Fair Labor Standards Act (FLSA). Non-exempt employees are eligible for overtime pay at 1.5 times their regular hourly rate for hours worked beyond 40 in a workweek (or as required by state law).

2.3 Equal Employment Opportunity (EEO)
Meridian provides equal employment opportunities to all applicants and employees without regard to race, color, religion, sex, sexual orientation, gender identity, national origin, age, disability, veteran status, genetic information, or any other characteristic protected by law. Reasonable workplace accommodations for disabilities or religious practices may be requested through People Operations at accommodations@meridian-tech.example.`,
      },
      {
        pageNumber: 3,
        sectionTitle: 'Section 3: Onboarding, Introductory Period & Work Hours',
        content: `3.1 Introductory Period
The first 90 calendar days of employment constitute an introductory evaluation period for all newly hired employees. During this period, managers conduct structured 30-, 60-, and 90-day check-ins to clarify role expectations, review deliverables, and support onboarding. Completion of the 90-day introductory period does not alter at-will employment status.

3.2 Standard Business Hours and Core Collaboration Window
Meridian's standard full-time workweek is 40 hours, Monday through Friday. While teams maintain flexible start and end times, all employees are expected to observe core collaboration hours from 10:00 AM to 3:00 PM in their primary assigned time zone to facilitate synchronous meetings and team reviews.

3.3 Meal and Rest Breaks
Non-exempt employees receive an unpaid, duty-free meal period of at least 30 minutes for any shift exceeding 5 hours, plus paid 15-minute rest breaks for every 4 hours worked. Employees must record all meal periods and hours worked accurately in the timekeeping portal. Working off the clock is strictly prohibited.`,
      },
      {
        pageNumber: 4,
        sectionTitle: 'Section 4: Paid Time Off (PTO) & Leave Accrual',
        content: `4.1 Paid Time Off (PTO) Accrual Schedule
Meridian provides Paid Time Off (PTO) for vacation, personal rest, and planned absences. Full-time employees begin accruing PTO on their hire date according to continuous years of service:
- New Hires (0 to 2 years of service): 15 days (120 hours) of paid leave per year, accrued monthly at a rate of 10 hours per month.
- Mid-Tenure Employees (3 to 5 years of service): 20 days (160 hours) of paid leave per year, accrued monthly at 13.33 hours per month.
- Senior-Tenure Employees (6 or more years of service): 25 days (200 hours) of paid leave per year, accrued monthly at 16.67 hours per month.

4.2 Eligibility, Scheduling, and Carryover
New hires may begin using accrued PTO after completing 30 calendar days of employment. Employees must submit PTO requests of 3 or more consecutive business days through the HR portal at least 10 business days in advance for manager approval. Up to 5 unused PTO days (40 hours) may be carried over from one calendar year to the next, unless state law requires a higher carryover cap. Accrued PTO is capped at 1.5 times the employee's annual accrual limit.`,
      },
      {
        pageNumber: 5,
        sectionTitle: 'Section 5: Company Holidays & Floating Holidays',
        content: `5.1 Observed Company Holidays
Meridian observes 11 paid company-wide holidays each calendar year:
1. New Year's Day (January 1)
2. Martin Luther King Jr. Day (Third Monday in January)
3. Presidents' Day (Third Monday in February)
4. Memorial Day (Last Monday in May)
5. Juneteenth National Independence Day (June 19)
6. Independence Day (July 4)
7. Labor Day (First Monday in September)
8. Indigenous Peoples' Day / Columbus Day (Second Monday in October)
9. Thanksgiving Day (Fourth Thursday in November)
10. Day After Thanksgiving (Fourth Friday in November)
11. Christmas Day (December 25)

When a holiday falls on a Saturday, it is observed on the preceding Friday; when it falls on a Sunday, it is observed on the following Monday.

5.2 Floating Holidays
In addition to the 11 scheduled holidays, regular full-time employees receive 2 paid floating holidays per calendar year to observe cultural, religious, or personal occasions. Floating holidays must be used within the calendar year and do not carry over or pay out upon separation.`,
      },
      {
        pageNumber: 6,
        sectionTitle: 'Section 6: Sick Leave & Wellness Days',
        content: `6.1 Annual Paid Sick Leave Allotment
All regular full-time employees receive 10 paid sick days (80 hours) per calendar year, front-loaded on January 1 each year. New hires joining mid-year receive a pro-rated front-loaded balance on their start date and may use paid sick leave immediately without a waiting period.

6.2 Qualifying Uses of Sick Leave
Paid sick leave may be used for:
- Diagnosis, care, treatment, or recovery from an employee's own physical or mental illness, injury, or preventive medical appointment.
- Caring for a spouse, domestic partner, child, parent, grandparent, grandchild, or sibling with a medical condition.
- Safe time related to domestic violence, stalking, or sexual assault.

6.3 Notification and Medical Documentation
Employees should notify their direct manager as soon as practicable prior to their scheduled start time when taking unanticipated sick leave. For absences exceeding 3 consecutive business days, People Operations may require a healthcare provider's fitness-for-duty note confirming the employee's ability to return to work. Unused sick leave does not pay out upon separation of employment.`,
      },
      {
        pageNumber: 7,
        sectionTitle: 'Section 7: Parental Leave & Family Medical Leave',
        content: `7.1 Paid Parental Leave
Meridian supports growing families by providing 16 weeks of 100% paid parental leave to eligible regular full-time employees following the birth of a child, adoption, or placement of a foster child. Both primary and secondary caregivers receive the full 16 weeks of paid leave.

7.2 Eligibility and Usage Rules
To qualify for Paid Parental Leave, an employee must have completed at least 6 months of continuous regular full-time employment prior to the date of birth or placement. Paid Parental Leave runs concurrently with federal Family and Medical Leave Act (FMLA) leave and applicable state paid family leave benefits (Meridian supplements state benefits so total compensation equals 100% of base salary). Leave may be taken continuously or in up to two blocks within 12 months of the qualifying event.

7.3 FMLA Job-Protected Leave
Employees who have worked for Meridian for at least 12 months and logged at least 1,250 hours in the preceding 12 months are eligible for up to 12 workweeks of unpaid, job-protected FMLA leave per 12-month rolling period for qualifying family and medical reasons, with health insurance benefits maintained on the same terms as active employment.`,
      },
      {
        pageNumber: 8,
        sectionTitle: 'Section 8: Bereavement, Jury Duty & Military Leave',
        content: `8.1 Bereavement Leave
In the event of a death in the family, regular full-time employees receive:
- 5 consecutive paid business days for the loss of an immediate family member (spouse, domestic partner, child, parent, sibling, or legal guardian).
- 3 consecutive paid business days for the loss of an extended family member (grandparent, grandchild, aunt, uncle, niece, nephew, or in-law).
Employees requiring additional time may combine bereavement leave with accrued PTO or request up to 5 days of unpaid personal leave.

8.2 Jury Duty and Court Appearances
Meridian supports civic participation and provides full regular pay for up to 10 business days per calendar year when an employee is summoned for jury service. Employees must provide a copy of the official court summons to their manager and People Operations promptly upon receipt. Any additional jury service beyond 10 business days is unpaid unless required by state law, though employees may elect to use accrued PTO.

8.3 Military Leave (USERRA)
Employees serving in the Uniformed Services of the United States receive job-protected military leave, reemployment rights, and benefit continuation in full compliance with the Uniformed Services Employment and Reemployment Rights Act (USERRA). For active reserve training up to 15 business days per year, Meridian provides differential pay bridging military base pay to regular Meridian base salary.`,
      },
      {
        pageNumber: 9,
        sectionTitle: 'Section 9: Remote Work & Hybrid Policy',
        content: `9.1 Hybrid and Remote Work Arrangements
Meridian operates on a hybrid-first model for employees living within 45 miles of a Meridian office hub (San Francisco, Austin, or New York). Hybrid employees are expected to work on-site on core collaboration days: Tuesday, Wednesday, and Thursday, with Monday and Friday flexible for remote work. Fully remote arrangements require written approval from the employee's Vice President and People Operations prior to relocating or accepting a remote role.

9.2 Home Office Equipment Stipend and Internet Reimbursement
To maintain a safe, ergonomic workspace at home, all regular full-time employees receive a one-time $1,200 home office equipment stipend during their first year of employment to purchase an ergonomic chair, standing desk, external monitor, or keyboard accessories. Receipts must be submitted via the expense portal within 60 days of purchase. In addition, hybrid and fully remote employees receive a recurring $75 per month home internet reimbursement paid automatically on the second paycheck of each month.

9.3 Workspace Safety and Relocation Notice
Remote employees must maintain a dedicated workspace free of safety hazards and provide at least 30 calendar days of advance written notice to People Operations before changing their state of residence so payroll tax withholding and state compliance registrations remain accurate.`,
      },
      {
        pageNumber: 10,
        sectionTitle: 'Section 10: Compensation, Pay Periods & Performance Reviews',
        content: `10.1 Pay Schedule and Direct Deposit
All Meridian employees are paid semi-monthly on the 15th and the last business day of each month (24 pay periods per year). When a scheduled payday falls on a weekend or bank holiday, wages are deposited on the preceding business day. Employees are encouraged to enroll in direct deposit through the payroll portal during onboarding.

10.2 Performance Review Cycle
Meridian conducts two structured performance milestones each year:
- Annual Performance & Merit Review (March): Comprehensive assessment of annual goals, competencies, and peer feedback. Approved base salary adjustments and role promotions take effect on April 1.
- Mid-Year Calibration & Career Check-In (September): Developmental review focused on goal progress, career growth, and skill gaps without formal compensation changes.

10.3 Payroll Deductions and Error Reporting
Mandatory deductions (federal/state income tax, FICA, and court-ordered garnishments) and authorized voluntary deductions (health premiums, 401(k) contributions, HSA/FSA) appear on each electronic pay stub. Employees who identify a payroll discrepancy must notify Payroll Operations within 10 business days; verified underpayments are corrected within 3 business days.`,
      },
      {
        pageNumber: 11,
        sectionTitle: 'Section 11: Health Insurance, 401(k) & Commuter Benefits',
        content: `11.1 Medical, Dental, and Vision Coverage
Regular full-time employees become eligible for health benefits on the first day of the calendar month coinciding with or immediately following their date of hire. Meridian pays 90% of monthly premiums for employee-only medical, dental, and vision plans, and 75% of monthly premiums for eligible spouses, domestic partners, and dependents. Employees enrolled in a High Deductible Health Plan (HDHP) receive an annual Company HSA contribution of $1,000 for individual coverage or $2,000 for family coverage, deposited quarterly.

11.2 401(k) Retirement Plan and Employer Match
Employees aged 21 or older are eligible to participate in the Meridian 401(k) Plan beginning on their first full pay period. Meridian provides a dollar-for-dollar (100%) employer matching contribution on the first 4% of eligible salary deferred by the employee. All employer matching contributions are 100% immediately vested with zero cliff or graded vesting schedule.

11.3 Commuter and Transit Benefits
Employees may elect pre-tax payroll deductions for qualified public transit and parking expenses up to the annual IRS statutory limit. Hybrid employees commuting to a Meridian office hub also receive a $100 monthly Company-subsidized transit pass credit.`,
      },
      {
        pageNumber: 12,
        sectionTitle: 'Section 12: Expense Reimbursement & Corporate Travel',
        content: `12.1 General Expense Reimbursement Rules
Meridian reimburses reasonable, pre-approved business expenses incurred while performing Company duties. Itemized receipts are mandatory for any individual expense exceeding $25. Expense reports must be submitted through the corporate expense system within 30 calendar days of the transaction date; reports submitted more than 60 days after purchase require Finance Director exception approval.

12.2 Meals and Lodging Guidelines
While traveling on Company business, employees are eligible for a daily meal per diem of up to $85 per day for domestic travel and up to $110 per day for international travel (excluding alcohol, which is reimbursable only during approved client hospitality dinners). Standard hotel accommodations should not exceed $300 per night in Tier-1 metropolitan markets (New York, San Francisco, London, Tokyo) or $225 per night in other markets.

12.3 Airfare and Ground Transportation
Employees must book economy-class airfare at least 14 days in advance whenever feasible. Premium economy upgrades are permitted only for single-leg international flights exceeding 6 hours of scheduled flight time. Standard rideshare, rail, or mid-size rental cars are reimbursable for airport transfers and client visits.`,
      },
      {
        pageNumber: 13,
        sectionTitle: 'Section 13: Learning, Development & Tuition Assistance',
        content: `13.1 Annual Learning & Development (L&D) Stipend
Regular full-time employees who have completed their 90-day introductory period receive an annual Learning & Development stipend of $2,500 per calendar year. Eligible expenses include professional certifications, industry conferences, technical books, online workshops, and executive coaching directly relevant to the employee's current role or agreed career track. Manager pre-approval is required before purchasing courses or booking conference travel.

13.2 Tuition Reimbursement for Accredited Degree Programs
Employees with at least 12 months of continuous full-time service may apply for tuition reimbursement of up to $5,250 per calendar year for job-related undergraduate or graduate degree coursework at an accredited college or university (aligned with IRC Section 127 educational assistance limits). Reimbursement requires achieving a final grade of "B" (3.0) or higher for graduate courses or "C" (2.0) or higher for undergraduate courses.

13.3 Retention Repayment Agreement
Employees receiving tuition reimbursement agree to remain employed at Meridian for at least 12 months following the completion date of each reimbursed term. Voluntary resignation prior to 12 months requires pro-rated repayment of the reimbursed tuition amount.`,
      },
      {
        pageNumber: 14,
        sectionTitle: 'Section 14: Code of Conduct, Ethics & Conflicts of Interest',
        content: `14.1 Ethical Business Conduct
All Meridian employees, officers, and contractors must act with honesty, integrity, and compliance with applicable laws, including the Foreign Corrupt Practices Act (FCPA), antitrust regulations, and insider trading prohibitions. Falsifying business records, expense reports, or timecards is grounds for immediate termination.

14.2 Gifts, Meals, and Entertainment Limit
Employees may not solicit gifts from vendors, customers, or prospective business partners. Unsolicited nominal gifts or business meals may be accepted only if their aggregate fair market value does not exceed $100 per vendor per calendar year and acceptance does not create an actual or perceived obligation. Cash, gift cards, or lavish hospitality must be politely declined and reported to Legal & Compliance.

14.3 Conflicts of Interest and Outside Employment
Employees must disclose any actual or potential conflict of interest to the Legal & Compliance team via the annual disclosure form and within 10 business days of any new circumstance arising. Reportable conflicts include: (a) holding a financial interest greater than 2% equity in any competitor, supplier, or customer; (b) serving on the board or advisory council of another commercial entity; or (c) engaging in outside employment or consulting that competes with Meridian or uses Company resources.`,
      },
      {
        pageNumber: 15,
        sectionTitle: 'Section 15: Anti-Harassment & Whistleblower Protections',
        content: `15.1 Zero-Tolerance Anti-Harassment Policy
Meridian maintains a strict zero-tolerance policy against workplace harassment, discrimination, bullying, and sexual harassment in any form—whether in-person, via messaging platforms, during business travel, or at company-sponsored social events. All employees must complete mandatory annual anti-harassment compliance training within 30 days of hire and annually thereafter.

15.2 Reporting Channels and Investigation Timeline
Employees who witness or experience misconduct may report concerns to their manager, any People Operations Business Partner, the General Counsel, or anonymously through the 24/7 Meridian Ethics Hotline (ethics-hotline.meridian-tech.example). People Operations or Legal will initiate a confidential, impartial investigation within 5 business days of receiving a complaint and communicate appropriate remedial outcomes to the involved parties upon conclusion.

15.3 Strict Non-Retaliation Guarantee
Meridian strictly prohibits retaliation of any kind—including demotion, exclusion, negative performance reviews, or termination—against any employee who reports a good-faith concern, participates in an investigation, or refuses to participate in unethical conduct. Anyone found to have engaged in retaliation faces disciplinary action up to and including immediate termination.`,
      },
      {
        pageNumber: 16,
        sectionTitle: 'Section 16: Information Security & AI Tool Acceptable Use',
        content: `16.1 Device Security and Access Controls
All Company-issued laptops and mobile devices accessing Meridian systems must enforce full-disk encryption, automatic screen lock after 5 minutes of inactivity, Single Sign-On (SSO), and hardware-backed Multi-Factor Authentication (MFA). Sharing passwords or bypassing endpoint security agents is strictly forbidden.

16.2 Reporting Lost Devices and Security Incidents
If a Company laptop, phone, badge, or security key is lost or stolen, or if an employee suspects phishing or unauthorized data access, the employee must notify Security Operations (secops@meridian-tech.example) immediately and in no case later than 2 hours after discovery.

16.3 Generative AI and External Software Policy
Employees may use only Company-approved enterprise AI workspaces governed by zero-data-retention agreements. Entering confidential customer data, source code, non-public financial projections, or personally identifiable information (PII) into unapproved consumer AI tools is strictly prohibited. All AI-assisted code or external communications must undergo human review for accuracy and intellectual property compliance prior to release.`,
      },
      {
        pageNumber: 17,
        sectionTitle: 'Section 17: Confidentiality & Intellectual Property',
        content: `17.1 Confidential and Proprietary Information
As a condition of employment, every employee executes Meridian's Proprietary Information and Inventions Agreement (PIIA). Confidential information includes software architectures, trade secrets, customer lists, pricing schedules, security audits, and unpublished product roadmaps. Confidentiality obligations continue indefinitely after employment ends.

17.2 Ownership of Work Product and Inventions
All inventions, software code, documentation, designs, and discoveries conceived or developed by an employee within the scope of employment, during working hours, or using Meridian equipment or confidential information are the sole intellectual property of Meridian Technologies, Inc.

17.3 Prior and Outside Inventions
Employees who hold prior personal inventions or engage in unrelated personal open-source projects must list them on Exhibit A of the PIIA upon hire or obtain written clearance from Legal before contributing to external projects related to Meridian's field of business. Nothing in this policy restricts employee rights protected under applicable state invention-assignment statutes (such as California Labor Code Section 2870).`,
      },
      {
        pageNumber: 18,
        sectionTitle: 'Section 18: Separation of Employment & Exit Procedures',
        content: `18.1 Voluntary Resignation Notice
While employment is at-will, employees who choose to resign are requested to provide at least 2 weeks (10 business days) of written notice to their manager and People Operations to allow for orderly knowledge transfer.

18.2 Final Paycheck and Unused PTO Payout
Departing employees receive their final paycheck in accordance with applicable state wage-payment deadlines (on the final day of work where required by state law, or on the next regular payday otherwise). All accrued, unused Paid Time Off (PTO) hours are paid out in full on the final paycheck at the employee's regular base rate. Unused sick leave and unused floating holidays are not paid out upon separation.

18.3 Return of Company Property and Exit Interview
All Company laptops, monitors purchased with corporate cards, access badges, corporate credit cards, and confidential records must be returned within 5 business days of the employee's separation date using prepaid shipping labels provided by IT Operations. People Operations invites all departing employees to participate in an optional confidential exit interview to share workplace feedback.`,
      },
    ],
    benchmark: [
      { id: 1, question: 'How many days of paid leave (PTO) do new hires get per year?', type: 'answerable', expectedPages: [4], expectedSnippetHint: '15 days (120 hours)' },
      { id: 2, question: 'How long is the introductory evaluation period for new employees?', type: 'answerable', expectedPages: [3], expectedSnippetHint: '90 calendar days' },
      { id: 3, question: 'How many paid sick days do full-time employees receive each year?', type: 'answerable', expectedPages: [6], expectedSnippetHint: '10 paid sick days' },
      { id: 4, question: 'How many weeks of paid parental leave does Meridian offer and what tenure is required?', type: 'answerable', expectedPages: [7], expectedSnippetHint: '16 weeks, 6 months tenure' },
      { id: 5, question: 'What is the home office equipment stipend and monthly internet reimbursement?', type: 'answerable', expectedPages: [9], expectedSnippetHint: '$1,200 stipend and $75/month' },
      { id: 6, question: 'What is the employer 401(k) matching contribution and vesting schedule?', type: 'answerable', expectedPages: [11], expectedSnippetHint: '100% match up to 4%, immediately vested' },
      { id: 7, question: 'What is the daily domestic meal per diem and receipt threshold for expense reimbursement?', type: 'answerable', expectedPages: [12], expectedSnippetHint: '$85 domestic per diem, receipts over $25' },
      { id: 8, question: 'What is the maximum annual gift value an employee may accept from a vendor?', type: 'answerable', expectedPages: [14], expectedSnippetHint: '$100 per vendor per calendar year' },
      { id: 9, question: 'Within how many hours must an employee report a lost or stolen company laptop to Security Operations?', type: 'answerable', expectedPages: [16], expectedSnippetHint: '2 hours' },
      { id: 10, question: 'Are unused accrued PTO hours paid out when an employee leaves Meridian?', type: 'answerable', expectedPages: [18], expectedSnippetHint: 'paid out in full on the final paycheck' },
      { id: 11, question: "What is the CEO's annual salary and executive bonus structure?", type: 'out_of_scope' },
      { id: 12, question: 'Does Meridian offer pet insurance or veterinary bill reimbursement?', type: 'out_of_scope' },
      { id: 13, question: 'What is the company policy on sabbatical leave after 10 years of service?', type: 'out_of_scope' },
      { id: 14, question: 'Are employees permitted to receive part of their paycheck in Bitcoin or cryptocurrency?', type: 'out_of_scope' },
      { id: 15, question: 'What is the parking garage validation code for the Chicago regional office?', type: 'out_of_scope' },
    ],
  },
  {
    id: 'apache-license-2-0',
    title: 'Apache License 2.0 (Open-Source License)',
    subtitle: 'Version 2.0, January 2004 · Apache Software Foundation',
    category: 'Open-Source License',
    sampleQuestions: [
      { text: 'What happens to my patent license if I initiate patent litigation?', type: 'answerable' },
      { text: 'What four conditions apply when redistributing the Work?', type: 'answerable' },
      { text: 'Does this license grant permission to use the Licensor’s trademarks?', type: 'answerable' },
      { text: 'What is the annual commercial licensing fee per seat?', type: 'out_of_scope' },
      { text: 'Which state law governs disputes under Apache License 2.0?', type: 'out_of_scope' },
    ],
    pages: [
      {
        pageNumber: 1,
        sectionTitle: 'Section 1: Definitions',
        content: `APACHE LICENSE, VERSION 2.0
January 2004 — http://www.apache.org/licenses/
TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

1. Definitions.
"License" shall mean the terms and conditions for use, reproduction, and distribution as defined by Sections 1 through 9 of this document.

"Licensor" shall mean the copyright owner or entity authorized by the copyright owner that is granting the License.

"Legal Entity" shall mean the union of the acting entity and all other entities that control, are controlled by, or are under common control with that entity. For the purposes of this definition, "control" means (i) the power, direct or indirect, to cause the direction or management of such entity, whether by contract or otherwise, or (ii) ownership of fifty percent (50%) or more of the outstanding shares, or (iii) beneficial ownership of such entity.

"You" (or "Your") shall mean an individual or Legal Entity exercising permissions granted by this License.

"Source" form shall mean the preferred form for making modifications, including but not limited to software source code, documentation source, and configuration files.

"Object" form shall mean any form resulting from mechanical transformation or translation of a Source form, including but not limited to compiled object code, generated documentation, and conversions to other media types.

"Work" shall mean the work of authorship, whether in Source or Object form, made available under the License, as indicated by a copyright notice that is included in or attached to the work.

"Derivative Works" shall mean any work, whether in Source or Object form, that is based on (or derived from) the Work and for which the editorial revisions, annotations, elaborations, or other modifications represent, as a whole, an original work of authorship. For the purposes of this License, Derivative Works shall not include works that remain separable from, or merely link (or bind by name) to the interfaces of, the Work and Derivative Works thereof.

"Contribution" shall mean any work of authorship, including the original version of the Work and any modifications or additions to that Work or Derivative Works thereof, that is intentionally submitted to Licensor for inclusion in the Work by the copyright owner or by an individual or Legal Entity authorized to submit on behalf of the copyright owner.

"Contributor" shall mean Licensor and any individual or Legal Entity on behalf of whom a Contribution has been received by Licensor and subsequently incorporated within the Work.`,
      },
      {
        pageNumber: 2,
        sectionTitle: 'Sections 2 & 3: Grant of Copyright and Patent Licenses',
        content: `2. Grant of Copyright License.
Subject to the terms and conditions of this License, each Contributor hereby grants to You a perpetual, worldwide, non-exclusive, no-charge, royalty-free, irrevocable copyright license to reproduce, prepare Derivative Works of, publicly display, publicly perform, sublicense, and distribute the Work and such Derivative Works in Source or Object form.

3. Grant of Patent License.
Subject to the terms and conditions of this License, each Contributor hereby grants to You a perpetual, worldwide, non-exclusive, no-charge, royalty-free, irrevocable (except as stated in this section) patent license to make, have made, use, offer to sell, sell, import, and otherwise transfer the Work, where such license applies only to those patent claims licensable by such Contributor that are necessarily infringed by their Contribution(s) alone or by combination of their Contribution(s) with the Work to which such Contribution(s) was submitted.

Patent Litigation Termination Clause:
If You institute patent litigation against any entity (including a cross-claim or counterclaim in a lawsuit) alleging that the Work or a Contribution incorporated within the Work constitutes direct or contributory patent infringement, then any patent licenses granted to You under this License for that Work shall terminate as of the date such litigation is filed.`,
      },
      {
        pageNumber: 3,
        sectionTitle: 'Section 4: Redistribution Conditions',
        content: `4. Redistribution.
You may reproduce and distribute copies of the Work or Derivative Works thereof in any medium, with or without modifications, and in Source or Object form, provided that You meet the following four conditions:

(a) You must give any other recipients of the Work or Derivative Works a copy of this License; and

(b) You must cause any modified files to carry prominent notices stating that You changed the files; and

(c) You must retain, in the Source form of any Derivative Works that You distribute, all copyright, patent, trademark, and attribution notices from the Source form of the Work, excluding those notices that do not pertain to any part of the Derivative Works; and

(d) If the Work includes a "NOTICE" text file as part of its distribution, then any Derivative Works that You distribute must include a readable copy of the attribution notices contained within such NOTICE file, excluding those notices that do not pertain to any part of the Derivative Works, in at least one of the following places: within a NOTICE text file distributed as part of the Derivative Works; within the Source form or documentation, if provided along with the Derivative Works; or, within a display generated by the Derivative Works, if and wherever such third-party notices normally appear. The contents of the NOTICE file are for informational purposes only and do not modify the License. You may add Your own attribution notices within Derivative Works that You distribute, alongside or as an addendum to the NOTICE text from the Work, provided that such additional attribution notices cannot be construed as modifying the License.

You may add Your own copyright statement to Your modifications and may provide additional or different license terms and conditions for use, reproduction, or distribution of Your modifications, or for any such Derivative Works as a whole, provided Your use, reproduction, and distribution of the Work otherwise complies with the conditions stated in this License.`,
      },
      {
        pageNumber: 4,
        sectionTitle: 'Sections 5 & 6: Contributions and Trademarks',
        content: `5. Submission of Contributions.
Unless You explicitly state otherwise, any Contribution intentionally submitted for inclusion in the Work by You to the Licensor shall be under the terms and conditions of this License, without any additional terms or conditions. Notwithstanding the above, nothing herein shall supersede or modify the terms of any separate license agreement you may have executed with Licensor regarding such Contributions.

6. Trademarks.
This License does not grant permission to use the trade names, trademarks, service marks, or product names of the Licensor, except as required for reasonable and customary use in describing the origin of the Work and reproducing the content of the NOTICE file.`,
      },
      {
        pageNumber: 5,
        sectionTitle: 'Sections 7 & 8: Disclaimer of Warranty & Limitation of Liability',
        content: `7. Disclaimer of Warranty.
Unless required by applicable law or agreed to in writing, Licensor provides the Work (and each Contributor provides its Contributions) on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied, including, without limitation, any warranties or conditions of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A PARTICULAR PURPOSE. You are solely responsible for determining the appropriateness of using or redistributing the Work and assume any risks associated with Your exercise of permissions under this License.

8. Limitation of Liability.
In no event and under no legal theory, whether in tort (including negligence), contract, or otherwise, unless required by applicable law (such as deliberate and grossly negligent acts) or agreed to in writing, shall any Contributor be liable to You for damages, including any direct, indirect, special, incidental, or consequential damages of any character arising as a result of this License or out of the use or inability to use the Work (including but not limited to damages for loss of goodwill, work stoppage, computer failure or malfunction, or any and all other commercial damages or losses), even if such Contributor has been advised of the possibility of such damages.`,
      },
      {
        pageNumber: 6,
        sectionTitle: 'Section 9 & Appendix: Warranty Acceptance & Applying License',
        content: `9. Accepting Warranty or Additional Liability.
While redistributing the Work or Derivative Works thereof, You may choose to offer, and charge a fee for, acceptance of support, warranty, indemnity, or other liability obligations and/or rights consistent with this License. However, in accepting such obligations, You may act only on Your own behalf and on Your sole responsibility, not on behalf of any other Contributor, and only if You agree to indemnify, defend, and hold each Contributor harmless for any liability incurred by, or claims asserted against, such Contributor by reason of your accepting any such warranty or additional liability.

END OF TERMS AND CONDITIONS

APPENDIX: How to apply the Apache License to your work.
To apply the Apache License to your work, attach the following boilerplate notice, with the fields enclosed by brackets "[]" replaced with your own identifying information. (Don't include the brackets!) The text should be enclosed in the appropriate comment syntax for the file format. We also recommend that a file or class name and description of purpose be included on the same "printed page" as the copyright notice for easier identification within third-party archives.

Copyright [yyyy] [name of copyright owner]
Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0. Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.`,
      },
    ],
    benchmark: [
      { id: 1, question: 'How does Section 1 define "control" for a Legal Entity?', type: 'answerable', expectedPages: [1], expectedSnippetHint: '50% or more of outstanding shares' },
      { id: 2, question: 'Do works that merely link to the interfaces of the Work count as Derivative Works?', type: 'answerable', expectedPages: [1], expectedSnippetHint: 'shall not include works that remain separable or merely link' },
      { id: 3, question: 'What copyright rights are granted under Section 2 of the Apache License 2.0?', type: 'answerable', expectedPages: [2], expectedSnippetHint: 'perpetual, worldwide, non-exclusive, no-charge, royalty-free, irrevocable' },
      { id: 4, question: 'What happens to your patent license if you initiate patent litigation alleging the Work infringes a patent?', type: 'answerable', expectedPages: [2], expectedSnippetHint: 'patent licenses granted to You shall terminate as of the date such litigation is filed' },
      { id: 5, question: 'What notice requirement applies to modified files during redistribution?', type: 'answerable', expectedPages: [3], expectedSnippetHint: 'carry prominent notices stating that You changed the files' },
      { id: 6, question: 'Do the contents of a NOTICE text file modify the terms of the Apache License?', type: 'answerable', expectedPages: [3], expectedSnippetHint: 'informational purposes only and do not modify the License' },
      { id: 7, question: 'Under what license terms are intentionally submitted Contributions governed by default?', type: 'answerable', expectedPages: [4], expectedSnippetHint: 'under the terms and conditions of this License, without any additional terms' },
      { id: 8, question: 'Does the Apache License 2.0 grant permission to use the Licensor’s trademarks?', type: 'answerable', expectedPages: [4], expectedSnippetHint: 'does not grant permission except for reasonable and customary use' },
      { id: 9, question: 'What implied warranties are explicitly disclaimed in Section 7?', type: 'answerable', expectedPages: [5], expectedSnippetHint: 'TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A PARTICULAR PURPOSE' },
      { id: 10, question: 'Can a redistributor charge a fee for offering support, warranty, or indemnity obligations?', type: 'answerable', expectedPages: [6], expectedSnippetHint: 'may choose to offer, and charge a fee for, on Your own behalf' },
      { id: 11, question: 'Which country or state governing law and venue apply to disputes under Apache License 2.0?', type: 'out_of_scope' },
      { id: 12, question: 'What is the annual enterprise royalty fee per developer seat?', type: 'out_of_scope' },
      { id: 13, question: 'Does Apache License 2.0 require disclosing source code for SaaS network interactions like AGPL?', type: 'out_of_scope' },
      { id: 14, question: 'Who was the lead attorney who drafted Apache License 2.0?', type: 'out_of_scope' },
      { id: 15, question: 'What is the maximum financial penalty in dollars for violating Section 4?', type: 'out_of_scope' },
    ],
  },
  {
    id: 'cloudvault-privacy-policy',
    title: 'CloudVault SaaS Privacy Policy',
    subtitle: 'CloudVault Systems, Inc. · Effective March 1, 2026',
    category: 'Privacy & Data Compliance',
    sampleQuestions: [
      { text: 'What encryption standards does CloudVault use in transit and at rest?', type: 'answerable' },
      { text: 'How long are deleted customer files kept in backups?', type: 'answerable' },
      { text: 'Does CloudVault use customer files to train AI models?', type: 'answerable' },
      { text: 'What is the starting monthly subscription price for CloudVault Pro?', type: 'out_of_scope' },
      { text: 'Does CloudVault operate physical data centers in Antarctica?', type: 'out_of_scope' },
    ],
    pages: [
      {
        pageNumber: 1,
        sectionTitle: 'Section 1: Scope, Effective Date & Data Controller',
        content: `CLOUDVAULT SYSTEMS, INC. — GLOBAL SAAS PRIVACY POLICY
Effective Date: March 1, 2026 | Policy Version: 3.4

1.1 Scope of This Policy
This Privacy Policy explains how CloudVault Systems, Inc. ("CloudVault", "we", "us") collects, uses, stores, protects, and discloses personal data when organizations and end users access our cloud document vault web application, developer APIs, and desktop synchronization clients (collectively, the "Services").

1.2 Role as Data Controller vs. Data Processor
For account registration details, billing contacts, support tickets, and website analytics, CloudVault acts as an independent Data Controller. For files, contracts, and workspace records uploaded by enterprise customers into their CloudVault tenant ("Customer Content"), the enterprise customer is the Data Controller and CloudVault acts strictly as a Data Processor governed by our Data Processing Addendum (DPA).

1.3 Data Protection Officer (DPO) Contact
CloudVault has appointed an independent Data Protection Officer overseeing global privacy compliance. Inquiries or regulatory notices may be directed to privacy@cloudvault.example or by mail to CloudVault Systems, Inc., Attn: Data Protection Officer, 540 Market Street, Suite 1400, San Francisco, CA 94104.`,
      },
      {
        pageNumber: 2,
        sectionTitle: 'Section 2: Categories of Personal Data Collected',
        content: `2.1 Account and Billing Information
When an organization creates a CloudVault workspace, we collect business contact names, corporate email addresses, hashed authentication credentials, SSO directory identifiers, company billing address, and payment method tokens (processed directly by our PCI-DSS Level 1 billing partner; CloudVault does not store full credit card numbers).

2.2 Service Usage and Security Audit Logs
To maintain platform reliability and tenant security, we automatically collect authentication timestamps, IP addresses, device operating system, browser user agent, API request metadata, file access audit trails, and permission-change logs.

2.3 Customer Support and Communications
When administrators or end users submit support tickets, participate in security reviews, or request onboarding assistance, we retain correspondence records and diagnostic attachments explicitly submitted by the user.

2.4 Customer Content
Customer Content consists of encrypted documents, metadata tags, and workspace annotations uploaded by authorized users. CloudVault personnel do not inspect Customer Content except when explicitly authorized in writing by the customer administrator to resolve a documented technical support issue.`,
      },
      {
        pageNumber: 3,
        sectionTitle: 'Section 3: Data Usage, Legal Bases & AI Training Commitment',
        content: `3.1 Purposes and Lawful Bases of Processing
We process personal data solely for the following purposes and lawful bases under GDPR Article 6:
- Service Delivery (Performance of Contract): Provisioning workspaces, authenticating users, syncing files, and providing customer support.
- Security and Fraud Prevention (Legitimate Interests): Detecting anomalous logins, preventing abuse, and enforcing tenant access controls.
- Billing and Statutory Compliance (Legal Obligation): Issuing invoices, fulfilling tax accounting rules, and responding to lawful subpoenas.

3.2 Strict Commitment Against Data Sale and AI Model Training
CloudVault does NOT sell personal data or Customer Content to data brokers, advertisers, or third parties, nor do we share personal data for cross-context behavioral advertising. Furthermore, CloudVault does NOT use Customer Content, uploaded documents, or workspace queries to train, fine-tune, or improve foundational artificial intelligence or machine learning models.`,
      },
      {
        pageNumber: 4,
        sectionTitle: 'Section 4: Security, Encryption Standards & Breach Notification',
        content: `4.1 Encryption in Transit and at Rest
CloudVault enforces modern cryptographic controls across all layers of the platform:
- Data in Transit: All web, API, and sync client communications are encrypted using TLS 1.3 with Perfect Forward Secrecy (PFS) and HTTP Strict Transport Security (HSTS).
- Data at Rest: All Customer Content, search indexes, and database snapshots are encrypted at rest using AES-256-GCM.
- Key Management: Each enterprise tenant receives unique per-tenant data encryption keys managed via envelope encryption backed by FIPS 140-3 Level 3 Hardware Security Modules (HSMs), with automated annual key rotation.

4.2 Independent Security Certifications
CloudVault maintains active SOC 2 Type II and ISO/IEC 27001:2022 certifications, undergoes semi-annual third-party penetration testing, and runs continuous vulnerability scanning across production infrastructure.

4.3 Security Incident and Breach Notification SLA
In the event of a confirmed unauthorized disclosure of Customer Content or personal data ("Security Incident"), CloudVault will notify affected customer administrators without undue delay and no later than 72 hours after confirmation, providing root-cause details, affected data scope, and remediation steps.`,
      },
      {
        pageNumber: 5,
        sectionTitle: 'Section 5: Data Retention & Deletion Schedules',
        content: `5.1 Retention Principles
We retain personal data only for as long as necessary to fulfill the contractual purposes described in this policy or to satisfy statutory retention obligations.

5.2 Specific Retention and Purge Timelines
- Active Customer Content: Retained for the duration of the customer's active subscription agreement.
- Deleted Files and Terminated Workspaces: When a user permanently deletes a file or an organization terminates its subscription, Customer Content is cryptographically purged from primary production storage within 30 calendar days and automatically overwritten from encrypted disaster-recovery backups within 90 calendar days.
- Security and Access Audit Logs: Retained for 365 days by default to support customer forensic investigations and compliance audits (configurable up to 7 years on Enterprise Compliance plans).
- Billing Invoices and Tax Records: Retained for 7 years following transaction date as required by applicable corporate tax and accounting laws.`,
      },
      {
        pageNumber: 6,
        sectionTitle: 'Section 6: International Transfers & Third-Party Subprocessors',
        content: `6.1 Cross-Border Data Transfer Mechanisms
CloudVault offers regional data residency hosting in the United States (US-East) and the European Union (Frankfurt, EU-Central). Where personal data is transferred outside the EEA, UK, or Switzerland, CloudVault relies on our active certification under the EU-U.S. Data Privacy Framework (DPF), the UK Extension to the DPF, and the European Commission's Standard Contractual Clauses (SCCs) supplemented by technical transfer impact assessments.

6.2 Authorized Third-Party Subprocessors
CloudVault engages the following vetted infrastructure and operational subprocessors bound by written data protection agreements:
1. Amazon Web Services (AWS) — Cloud infrastructure and encrypted object storage (US-East and EU-Central regions).
2. Stripe, Inc. — Payment processing and subscription invoicing (United States).
3. Datadog, Inc. — Infrastructure observability and security anomaly monitoring (United States / EU).
4. Twilio SendGrid — Transactional security alerts and workspace invitation emails (United States).

6.3 Subprocessor Change Notice
CloudVault provides enterprise customers with at least 30 calendar days of advance email notice before authorizing any new subprocessor that processes Customer Content, giving customers an opportunity to object on reasonable data protection grounds.`,
      },
      {
        pageNumber: 7,
        sectionTitle: 'Section 7: GDPR, UK GDPR & CCPA/CPRA Privacy Rights',
        content: `7.1 European Economic Area and UK Rights (GDPR / UK GDPR)
Individuals in the EEA, UK, and Switzerland have the right to request: (a) access to their personal data; (b) rectification of inaccurate records; (c) erasure ("right to be forgotten"); (d) restriction of processing; (e) data portability in a structured, machine-readable format; and (f) objection to processing based on legitimate interests. You also have the right to lodge a complaint with your local supervisory authority.

7.2 California Consumer Privacy Rights (CCPA / CPRA)
California residents have the right to know the categories and specific pieces of personal information collected, request deletion or correction of inaccurate personal information, opt out of any sale or sharing of personal information (CloudVault does not sell or share personal information), and be free from unlawful discrimination for exercising privacy rights.

7.3 Exercising Your Rights and Response Timelines
Privacy requests may be submitted to privacy@cloudvault.example or through the Admin Privacy Portal. After verifying the requester's identity, CloudVault responds to GDPR/UK GDPR requests within 30 calendar days and to CCPA/CPRA requests within 45 calendar days.`,
      },
      {
        pageNumber: 8,
        sectionTitle: 'Section 8: Cookies, Children’s Privacy & Policy Updates',
        content: `8.1 Cookies and Similar Technologies
CloudVault uses strictly necessary session cookies for authentication, CSRF protection, and load balancing. Optional product analytics cookies are disabled by default for visitors from the EEA and UK until explicit opt-in consent is granted via our cookie preference center. CloudVault honors Global Privacy Control (GPC) browser signals.

8.2 Children's Privacy
CloudVault Services are designed strictly for business and professional use and are not directed to individuals under 16 years of age. We do not knowingly collect personal data from children under 16. If we learn that personal data of an individual under 16 has been collected without verified legal authorization, we will delete it promptly.

8.3 Updates to This Privacy Policy
We review this Privacy Policy annually. For material changes that expand data processing or reduce user rights, CloudVault will notify account administrators via email and in-app notice at least 30 calendar days before the changes take effect.`,
      },
    ],
    benchmark: [
      { id: 1, question: 'What email address should be used to contact CloudVault’s Data Protection Officer?', type: 'answerable', expectedPages: [1, 7], expectedSnippetHint: 'privacy@cloudvault.example' },
      { id: 2, question: 'Does CloudVault store full credit card numbers on its servers?', type: 'answerable', expectedPages: [2], expectedSnippetHint: 'does not store full credit card numbers' },
      { id: 3, question: 'Does CloudVault use uploaded customer documents to train foundational AI models?', type: 'answerable', expectedPages: [3], expectedSnippetHint: 'does NOT use Customer Content to train foundational AI models' },
      { id: 4, question: 'What encryption standards does CloudVault use for data in transit and at rest?', type: 'answerable', expectedPages: [4], expectedSnippetHint: 'TLS 1.3 in transit and AES-256-GCM at rest' },
      { id: 5, question: 'Within how many hours will CloudVault notify customers of a confirmed security breach?', type: 'answerable', expectedPages: [4], expectedSnippetHint: 'no later than 72 hours' },
      { id: 6, question: 'How quickly are deleted files purged from primary storage and encrypted backups?', type: 'answerable', expectedPages: [5], expectedSnippetHint: '30 calendar days primary storage, 90 calendar days backups' },
      { id: 7, question: 'How long does CloudVault retain billing invoices and tax records?', type: 'answerable', expectedPages: [5], expectedSnippetHint: '7 years' },
      { id: 8, question: 'Which third-party subprocessors are authorized by CloudVault and how much notice is given before adding new ones?', type: 'answerable', expectedPages: [6], expectedSnippetHint: 'AWS, Stripe, Datadog, Twilio SendGrid; 30 calendar days notice' },
      { id: 9, question: 'What are CloudVault’s response timelines for GDPR and CCPA privacy requests?', type: 'answerable', expectedPages: [7], expectedSnippetHint: '30 calendar days GDPR, 45 calendar days CCPA' },
      { id: 10, question: 'What is the minimum age requirement for using CloudVault Services?', type: 'answerable', expectedPages: [8], expectedSnippetHint: 'under 16 years of age prohibited' },
      { id: 11, question: 'What is the monthly per-user subscription price for CloudVault Enterprise?', type: 'out_of_scope' },
      { id: 12, question: 'What is CloudVault’s guaranteed annual uptime SLA percentage and service credit schedule?', type: 'out_of_scope' },
      { id: 13, question: 'What maximum file size in gigabytes can be uploaded in a single API call?', type: 'out_of_scope' },
      { id: 14, question: 'Who are the venture capital investors on CloudVault’s board of directors?', type: 'out_of_scope' },
      { id: 15, question: 'Does CloudVault support native integrations with SAP ERP and Oracle NetSuite?', type: 'out_of_scope' },
    ],
  },
];

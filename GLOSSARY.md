# Underwriting Workbench

The workspace an insurance underwriter uses to triage incoming work, follow a portfolio of accounts, and manage the policies of each account.

## Language

### People

**Underwriter**:
The person who evaluates accounts and may change them. Every account has one.
_Avoid_: Owner, agent

**Viewer**:
A person who can read everything an underwriter sees but change nothing.
_Avoid_: Guest, read-only user

**Broker**:
The firm that represents the insured organization and brings its business to the underwriter.
_Avoid_: Agent, partner

### Accounts and policies

**Account**:
An organization that is insured, or is seeking insurance.
_Avoid_: Client, customer, applicant

**Policy**:
One insurance contract, in force or pending, belonging to exactly one account and covering one line of business.
_Avoid_: Contract, coverage

**Line of Business**:
The category of risk a policy covers, such as Marine Cargo or General Liability.
_Avoid_: LOB, product, policy type

**Account Status**:
Where the account stands with the underwriter today, such as Active or Under Review.
_Avoid_: Stage, state

**Lifecycle Stage**:
The step an account has reached in the sequence Submitted, Review, Quote, Bind, Issue, Renew.
_Avoid_: Account status, progress

**Compliance Check**:
A verification an account must pass, such as KYC or regulatory approval.
_Avoid_: Document, requirement

### Assessment

**Winnability**:
The estimated likelihood of winning or keeping an account's business, given as a percentage and a named rating.
_Avoid_: Win rate, score

**Winnability Factor**:
A named influence that raises or lowers winnability by a stated number of percentage points.
_Avoid_: Driver, reason

**Recommendation**:
A suggested action expected to improve an account's outlook, which an underwriter may apply.
_Avoid_: Tip, suggestion

**Triage Score**:
The number that ranks how much attention an account deserves relative to others.
_Avoid_: Priority, rank

**Appetite**:
How willing the insurer is to take on an account's kind of risk: High, Medium or Cautious.
_Avoid_: Interest, risk level

**Loss Ratio**:
Losses as a percentage of premium. Lower is better.
_Avoid_: Claims rate

**Rate Change**:
The percentage difference between a policy's renewal premium and its expiring premium. It does not exist for a policy with no expiring premium.
_Avoid_: Increase, growth

### Work

**Work Item**:
A single piece of work in the work queue, raised by an originator about an account.
_Avoid_: Ticket, request

**Open Task**:
A work item assigned to the current user.
_Avoid_: To-do, notification

### Communication

**Message**:
Something a person outside the insurer wrote to the underwriter about an account. It is New, Read or Responded.
_Avoid_: Email, conversation, notification

**Attachment**:
A file that came with a message.
_Avoid_: Document, upload

**Reply**:
The answer of an underwriter to a message. It belongs to that message, which it makes Responded.
_Avoid_: Response, comment, message

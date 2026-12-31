// Built-in quiz questions for every course in skillCatalog.js, so the course
// quiz works with no server or API key.
//
// Layout: quizBank[courseNumber] = [milestone 1 questions, milestone 2, milestone 3]
// Each question: [question, correct answer, wrong 1, wrong 2, wrong 3, explanation]
// The explanation is shown after the test to teach the right answer.
// The correct answer is written first; CourseQuiz shuffles the options each
// time, so the position of the right answer is never predictable.

export const quizBank = {
  // HTML & Responsive CSS
  '01': [
    [
      ['Which element best marks the main navigation links of a page?', '<nav>', '<span>', '<section class="menu">', '<aside>', '<nav> is the semantic element for main navigation links, so screen readers and search engines can find the menu quickly.'],
      ['Why add alt text to an image?', 'It describes the image for screen readers and when the image fails to load', 'It makes the image load faster', 'It resizes the image', 'It adds a border', 'Alt text is a written description of an image. Screen reader users hear it, and everyone sees it if the image fails to load.'],
    ],
    [
      ['Which CSS feature changes the layout based on screen width?', 'Media queries', 'Pseudo-elements', 'Keyframe animations', 'Font-face rules', 'Media queries apply CSS only when a condition such as screen width is met, which is how one page adapts to phones and desktops.'],
      ['In the box model, what sits between the content and the border?', 'Padding', 'Margin', 'Outline', 'Gap', 'From the inside out the box model is content, padding, border, then margin. Padding is the space between content and border.'],
    ],
    [
      ['What does "mobile-first" mean?', 'Write base styles for small screens, then add wider-screen rules', 'Design only for phones', 'Design for desktop, then shrink', 'Use fixed pixel widths', 'Mobile-first means writing simple base styles for small screens, then adding min-width media queries to enhance larger layouts.'],
      ['Which tag makes a page scale correctly on phones?', '<meta name="viewport" content="width=device-width, initial-scale=1">', '<meta charset="utf-8">', '<meta name="author">', '<link rel="mobile">', 'The viewport meta tag tells phones to use the real device width instead of a zoomed-out desktop width, so responsive CSS works.'],
    ],
  ],

  // JavaScript Foundations
  '02': [
    [
      ['Which keyword declares a variable that cannot be reassigned?', 'const', 'let', 'var', 'static', 'const declares a binding that cannot be reassigned. let allows reassignment, and var is the older function-scoped form.'],
      ['What does typeof "5" return?', '"string"', '"number"', '"undefined"', '"object"', 'Anything inside quotes is a string, so typeof "5" returns "string" even though it looks like a number.'],
    ],
    [
      ['Which array method returns a new array with only the items that pass a test?', 'filter', 'map', 'forEach', 'reduce', 'filter returns a new array holding only the items for which the test function returns true. map transforms every item instead.'],
      ['What does [1, 2, 3].map(n => n * 2) return?', '[2, 4, 6]', '[1, 2, 3]', '12', 'undefined', 'map runs the function on each item and returns a new array of the results, so each number is doubled: [2, 4, 6].'],
    ],
    [
      ['How do you run a function when a button is clicked?', 'button.addEventListener("click", fn)', 'button.click = fn()', 'document.listen("click")', 'button.onload(fn)', 'addEventListener("click", fn) registers fn to run on every click. Writing fn() would call it immediately instead of passing it.'],
      ['Where do console.log messages appear in the browser?', 'The DevTools Console', 'The Elements panel', 'The page footer', 'The address bar', 'console.log output appears in the Console panel of the browser DevTools (open it with F12), where errors are reported too.'],
    ],
  ],

  // React Components and State
  '03': [
    [
      ['What does JSX compile to?', 'Calls that create React elements', 'Plain HTML strings', 'CSS rules', 'SQL queries', 'JSX is syntax sugar: the build tool compiles each tag into a call that creates a React element describing the UI.'],
      ['How does a parent component pass data to a child?', 'Through props', 'Through cookies', 'Through global CSS', 'It cannot', 'Props are the inputs a parent passes to a child component, like function arguments. Data flows down from parent to child.'],
    ],
    [
      ['Which hook stores a value that re-renders the component when it changes?', 'useState', 'useRef', 'useId', 'useLayout', 'useState returns the current value and a setter. Calling the setter schedules a re-render with the new value.'],
      ['In a controlled input, where does the displayed value come from?', 'Component state', 'The DOM only', 'localStorage', 'The URL', 'In a controlled input, React state is the single source of truth: the input shows the state and onChange updates it.'],
    ],
    [
      ['What is "lifting state up"?', 'Moving state to a shared parent so siblings can use it', 'Saving state on the server', 'Using a global variable', 'Deleting unused state', 'When siblings need the same data, move the state to their closest common parent and pass it down as props. This is lifting state up.'],
      ['Why give each item in a rendered list a key?', 'So React can track items between renders', 'To style the items', 'To make them clickable', 'To sort them', 'Keys give each list item a stable identity, so React can match items between renders and update, move or remove the right ones.'],
    ],
  ],

  // Git and GitHub
  '04': [
    [
      ['Which command creates a new, empty Git repository?', 'git init', 'git clone', 'git push', 'git merge', 'git init turns the current folder into a new Git repository. git clone instead copies an existing repository.'],
      ['What does a .gitignore file do?', 'Lists files Git should not track', 'Deletes files', 'Hides old commits', 'Encrypts the repository', '.gitignore lists patterns, such as node_modules or .env, that Git should leave untracked.'],
    ],
    [
      ['What is the correct order to save a change?', 'git add, then git commit', 'git commit, then git add', 'git push, then git add', 'git merge, then git commit', 'git add stages the changes you want, then git commit records the staged snapshot. Unstaged changes are not included in the commit.'],
      ['Which command creates and switches to a new branch?', 'git checkout -b feature', 'git branch -d feature', 'git remote feature', 'git stash feature', 'git checkout -b name creates the branch and switches to it in one step. git switch -c does the same in newer versions of Git.'],
    ],
    [
      ['Which command uploads your local commits to GitHub?', 'git push', 'git pull', 'git fetch', 'git add', 'git push sends your local commits to the remote repository, such as GitHub. git pull does the opposite and downloads new commits.'],
      ['What is a pull request?', 'A request to review and merge your branch', 'A command that downloads code', 'A way to delete a branch', 'A backup of the repository', 'A pull request asks the maintainers to review your branch and merge it. It is where discussion and code review happen.'],
    ],
  ],

  // Python Basics
  '05': [
    [
      ['What does 7 // 2 give in Python?', '3', '3.5', '4', '2', '// is floor division: it divides and rounds down to a whole number, so 7 // 2 is 3. The normal / operator would give 3.5.'],
      ['Which keyword adds another condition after an if?', 'elif', 'else if', 'elseif', 'otherwise', 'Python uses elif, short for "else if", to test another condition after an if.'],
    ],
    [
      ['Which structure stores key-value pairs?', 'dict', 'list', 'tuple', 'set', 'A dict (dictionary) maps keys to values, such as {"name": "Asha"}. Lists are ordered items and sets hold unique items.'],
      ['Which of these cannot be changed after it is created?', 'tuple', 'list', 'dict', 'set', 'Tuples are immutable: once created, their items cannot be changed. Lists, dicts and sets can all be modified.'],
    ],
    [
      ['Which block handles errors?', 'try / except', 'catch / throw', 'error / handle', 'if / error', 'Code that might fail goes inside try. If an error happens, the matching except block runs instead of crashing the program.'],
      ['Why use a virtual environment?', 'To keep each project\u2019s packages separate', 'To make code run faster', 'To encrypt code', 'To install Python itself', 'A virtual environment gives each project its own packages and versions, so different projects do not conflict.'],
    ],
  ],

  // Flask and SQLite
  '06': [
    [
      ['Which Flask helper turns a dictionary into a JSON response?', 'jsonify', 'render', 'dump_page', 'send_text', 'jsonify turns a Python dictionary or list into a JSON response with the right content type, which is what a frontend expects from an API.'],
      ['Which HTTP status code means "created"?', '201', '200', '404', '500', '201 Created means the request worked and a new resource was made. 200 is general success, 404 is not found and 500 is a server error.'],
    ],
    [
      ['Why use parameterized queries?', 'They prevent SQL injection', 'They run faster', 'They shorten the code', 'They format the output', 'Placeholders such as ? keep user input separate from the SQL text, so input is never run as SQL. This blocks SQL injection.'],
      ['Which SQL statement adds a new row?', 'INSERT', 'SELECT', 'UPDATE', 'ALTER', 'INSERT adds new rows. SELECT reads rows, UPDATE changes existing rows and ALTER changes a table\'s structure.'],
    ],
    [
      ['How should passwords be stored?', 'As salted hashes', 'As plain text', 'As Base64', 'With reversible encryption', 'Store a salted hash, for example from generate_password_hash. It cannot be reversed, so a leaked database does not reveal passwords.'],
      ['What does CORS control?', 'Which websites\u2019 browsers may call your API', 'Database access', 'CSS loading', 'Session length', 'CORS is a browser rule: the server must say which origins may call it, otherwise the browser blocks the frontend\'s requests.'],
    ],
  ],

  // SQL and Relational Databases
  '07': [
    [
      ['Which clause filters rows?', 'WHERE', 'ORDER BY', 'GROUP BY', 'LIMIT', 'WHERE keeps only the rows that match a condition. ORDER BY sorts, GROUP BY groups rows and LIMIT caps how many are returned.'],
      ['Which query counts rows in each category?', 'SELECT category, COUNT(*) FROM items GROUP BY category', 'SELECT COUNT category FROM items', 'SELECT category FROM items COUNT', 'COUNT items BY category', 'GROUP BY puts rows into groups and COUNT(*) counts the rows in each group, giving one count per category.'],
    ],
    [
      ['What does an INNER JOIN return?', 'Only rows that match in both tables', 'All rows from the left table', 'All rows from both tables', 'Only rows with no match', 'INNER JOIN keeps only rows where the join condition matches in both tables. A LEFT JOIN would also keep unmatched left rows.'],
      ['What is a foreign key?', 'A column that refers to the primary key of another table', 'A column that encrypts data', 'A duplicate index', 'Any text column', 'A foreign key stores the primary key of a row in another table, which links the two tables together.'],
    ],
    [
      ['Why normalize a database?', 'To reduce duplicated data and update mistakes', 'To make tables larger', 'To avoid using keys', 'To stop using SQL', 'Normalization splits data into related tables so each fact is stored once, avoiding duplicates and inconsistent updates.'],
      ['What does an index do?', 'Speeds up lookups on a column', 'Removes duplicate rows', 'Encrypts a column', 'Joins two tables', 'An index lets the database find rows by a column without scanning the whole table, at a small cost when writing data.'],
    ],
  ],

  // REST APIs and JSON
  '08': [
    [
      ['Which status code means "not found"?', '404', '200', '301', '500', '404 Not Found means the server has nothing at that URL. 200 is success, 301 is a redirect and 500 is a server error.'],
      ['Which HTTP method normally creates a new resource?', 'POST', 'GET', 'HEAD', 'TRACE', 'POST sends data to create a new resource. GET only reads data and should not change anything on the server.'],
    ],
    [
      ['What does fetch() return?', 'A promise', 'JSON directly', 'A plain string', 'Nothing', 'fetch returns a promise that resolves to a Response, so you await it, then call response.json() to read the data.'],
      ['What should you check on the response before reading data?', 'response.ok', 'document.ready', 'window.size', 'cookie.length', 'fetch does not throw on 404 or 500, so check response.ok before using the data and handle the error case.'],
    ],
    [
      ['Which is the best URL for the list of users?', '/users', '/getUsers', '/user/list/all', '/doUsers', 'REST URLs name resources with nouns, such as /users, and let the HTTP method (GET, POST and so on) describe the action.'],
      ['What does CRUD stand for?', 'Create, Read, Update, Delete', 'Copy, Run, Undo, Deploy', 'Cache, Route, Upload, Debug', 'Create, Redirect, Upload, Delete', 'CRUD is the four basic data operations: Create, Read, Update and Delete. They map to POST, GET, PUT or PATCH, and DELETE.'],
    ],
  ],

  // Python for Data Analysis
  '09': [
    [
      ['What is the main two-dimensional table type in pandas?', 'DataFrame', 'Series', 'Tensor', 'Matrix2D', 'A DataFrame is a table with rows and labeled columns. A Series is a single column of that table.'],
      ['Which function reads a CSV file into a DataFrame?', 'pd.read_csv', 'pd.open_csv', 'pd.load_table', 'pd.csv_read', 'pd.read_csv(path) reads a CSV file and returns a DataFrame.'],
    ],
    [
      ['Which method finds missing values?', 'isna()', 'blank()', 'empty()', 'nullify()', 'isna() is True wherever a value is missing, and df.isna().sum() counts the gaps in each column.'],
      ['What is groupby used for?', 'Splitting data into groups so you can aggregate each one', 'Sorting columns alphabetically', 'Deleting columns', 'Drawing charts', 'groupby splits the rows into groups by a column, then you apply an aggregation such as mean or sum to each group.'],
    ],
    [
      ['What is a good first step in an analysis?', 'Define the question and inspect the data', 'Train a deep network', 'Deploy the results', 'Delete rows with gaps', 'Start by writing down the question you want answered, then inspect the data\'s shape, types and gaps before analysing anything.'],
      ['What does df.describe() show?', 'Summary statistics for numeric columns', 'The file path', 'Syntax errors', 'Memory addresses', 'describe() reports count, mean, standard deviation, minimum, quartiles and maximum for numeric columns, a quick overview of the data.'],
    ],
  ],

  // Data Visualization
  '10': [
    [
      ['Which chart suits a trend over time?', 'Line chart', 'Pie chart', 'Histogram', 'Word cloud', 'Line charts connect points in order, so changes over time are easy to see. Pie charts and word clouds do not show trends well.'],
      ['What does plt.xlabel("Month") set?', 'The label of the x-axis', 'The chart title', 'The legend', 'The grid', 'xlabel sets the text under the x-axis. title() sets the chart title and legend() adds the key.'],
    ],
    [
      ['What does a histogram show?', 'The distribution of one numeric variable', 'A trend over time', 'Parts of a whole', 'A map', 'A histogram groups values into bins to show how one numeric variable is distributed, including its shape and spread.'],
      ['Which choice can make a chart misleading?', 'A y-axis that does not start at zero for a bar chart', 'Labelled axes', 'A consistent scale', 'A clear title', 'Bars encode value by length, so cutting the axis off above zero makes small differences look big. Start bar charts at zero.'],
    ],
    [
      ['What is an annotation used for?', 'Highlighting a key point on the chart', 'Making the file smaller', 'Hiding data', 'Changing the data', 'Annotations such as text or arrows draw the reader\'s eye to the important point, so the chart makes its argument clearly.'],
      ['What should a data story end with?', 'A clear takeaway', 'More colours', 'The raw table', 'A longer legend', 'A data story should finish with the takeaway: what the data shows and why it matters, stated in plain words.'],
    ],
  ],

  // Machine Learning Foundations
  '11': [
    [
      ['In supervised learning, what are labels?', 'The correct outputs the model learns to predict', 'The input columns', 'The model weights', 'The test split', 'Labels are the known correct answers in the training data. The model learns to map features (inputs) to labels.'],
      ['Why keep a separate test set?', 'To measure performance on unseen data', 'To train faster', 'To get more data', 'To reduce features', 'A test set the model never trained on shows how it performs on new data, which is what matters in real use.'],
    ],
    [
      ['Logistic regression is mainly used for what?', 'Classification', 'Image generation', 'Sorting data', 'Clustering only', 'Despite the name, logistic regression predicts classes, such as spam or not spam, by estimating probabilities.'],
      ['What does cross-validation do?', 'Evaluates the model over several train/validation splits', 'Trains the model twice', 'Removes outliers', 'Adds more epochs', 'Cross-validation splits the data several ways, trains and validates on each split, and averages the scores for a more reliable estimate.'],
    ],
    [
      ['What is precision?', 'True positives / (true positives + false positives)', 'True positives / (true positives + false negatives)', 'Correct predictions / all predictions', 'False positives / all negatives', 'Precision = TP / (TP + FP): of everything predicted positive, the share that really was positive. The second formula is recall.'],
      ['What is overfitting?', 'Doing well on training data but poorly on new data', 'Doing poorly on everything', 'Training too quickly', 'Using too little memory', 'An overfit model memorizes the training data, including noise, so it scores high on training data but poorly on new data.'],
    ],
  ],

  // Deep Learning Essentials
  '12': [
    [
      ['What does backpropagation compute?', 'Gradients used to update the weights', 'The dataset split', 'The learning rate', 'The labels', 'Backpropagation calculates how much each weight contributed to the error (the gradient), so gradient descent can adjust the weights.'],
      ['Why do networks use activation functions?', 'To add non-linearity', 'To store data', 'To split data', 'To compress files', 'Without activation functions, stacked layers behave like one linear function. Activations add the non-linearity that lets networks learn complex patterns.'],
    ],
    [
      ['What does dropout do?', 'Randomly switches off units during training to reduce overfitting', 'Deletes rows of data', 'Stops training early', 'Raises the learning rate', 'Dropout randomly turns off some units on each training step, so the network cannot rely on any single unit. This reduces overfitting.'],
      ['When does early stopping end training?', 'When validation loss stops improving', 'After the first epoch', 'When training loss is zero', 'When the file is saved', 'Early stopping watches validation loss and ends training when it stops improving, before the model starts to overfit.'],
    ],
    [
      ['Which kind of network is best known for image tasks?', 'Convolutional neural network', 'Linear regression', 'Decision stump', 'k-means', 'Convolutional neural networks slide filters across an image to detect edges, shapes and patterns, which suits image tasks.'],
      ['What is data augmentation?', 'Creating varied training examples by transforming existing ones', 'Deleting noisy data', 'Compressing the dataset', 'Labelling data by hand', 'Augmentation creates new training examples by flipping, rotating or cropping existing ones, which helps the model generalize.'],
    ],
  ],

  // TypeScript Essentials
  '13': [
    [
      ['How do you describe the shape of an object in TypeScript?', 'With an interface or a type alias', 'With a CSS class', 'With a try block', 'With a loop', 'Interfaces and type aliases both describe the shape of an object: which properties it has and what their types are.'],
      ['What is string | number called?', 'A union type', 'A tuple', 'An enum', 'A generic', 'A union type, written with |, allows a value to be one of several types, such as a string or a number.'],
    ],
    [
      ['What do generics let you do?', 'Write reusable code that works with many types', 'Skip type checking', 'Run code faster', 'Import modules', 'Generics are type parameters, like the T in Array<T>, so one function or class can work safely with many types.'],
      ['What is type narrowing?', 'Using checks such as typeof to refine a type', 'Making the bundle smaller', 'Deleting types', 'Casting everything to any', 'Narrowing uses checks such as typeof, instanceof or equality, so TypeScript knows a more specific type inside that branch.'],
    ],
    [
      ['What does tsconfig.json do?', 'Configures the TypeScript compiler', 'Lists npm scripts', 'Stores app data', 'Holds lint results', 'tsconfig.json holds the compiler options, such as the target version, strictness and which files to include.'],
      ['How do you type the props of a React component?', 'Define an interface and use it for the props parameter', 'Put types in a CSS file', 'Use the useEffect hook', 'Add a key', 'Describe the props with an interface or type, then annotate the component\'s props parameter with it, so TypeScript checks every use.'],
    ],
  ],

  // Web Accessibility
  '14': [
    [
      ['Which element is best for a clickable action?', '<button>', '<div onclick>', '<span>', '<p>', 'A button can be focused, works with Enter and Space, and is announced as a button by assistive tools, with no extra code.'],
      ['How should heading levels be used?', 'In a logical order such as h1, h2, h3', 'Randomly for styling', 'Only h4', 'Skipping levels to change size', 'Headings form an outline that screen reader users navigate by, so levels should follow a logical order. Use CSS to change size.'],
    ],
    [
      ['What do keyboard users need to see on a focused control?', 'A visible focus indicator', 'A hidden outline', 'A faster animation', 'A larger image', 'Keyboard users need a visible focus indicator to know where they are. Removing outlines without a replacement makes pages hard to use.'],
      ['What does a skip link do?', 'Lets keyboard users jump past repeated navigation', 'Redirects to another site', 'Hides the header', 'Logs the user in', 'A skip link, usually the first focusable item, lets keyboard users jump straight to the main content.'],
    ],
    [
      ['What is the WCAG AA contrast ratio for normal text?', '4.5 : 1', '2 : 1', '1.5 : 1', '10 : 1', 'WCAG AA requires at least 4.5:1 contrast for normal text (3:1 for large text) so it stays readable for low-vision users.'],
      ['What is the first rule of ARIA?', 'Use a native HTML element when one exists', 'Add ARIA to every element', 'Avoid HTML', 'Give every element a role', 'Native elements already have the right meaning and keyboard support. Use ARIA only when HTML cannot express what you need.'],
    ],
  ],

  // Command Line Basics
  '15': [
    [
      ['Which command changes the current directory?', 'cd', 'mv', 'cp', 'rm', 'cd (change directory) moves you into another folder. mv moves files, cp copies them and rm removes them.'],
      ['Which command lists the files in a directory on macOS or Linux?', 'ls', 'mk', 'show', 'open', 'ls lists files and folders on macOS and Linux. On Windows Command Prompt the equivalent is dir.'],
    ],
    [
      ['What does the | (pipe) do?', 'Sends one command\u2019s output into the next command', 'Deletes a file', 'Starts a comment', 'Runs a command in the background', 'The pipe takes the output of the command on its left and feeds it as input to the command on its right, for example ls | grep txt.'],
      ['What is grep used for?', 'Searching text for a pattern', 'Copying files', 'Listing processes', 'Installing packages', 'grep searches text for lines that match a pattern, in files or in piped output.'],
    ],
    [
      ['What does npm install do?', 'Installs a project\u2019s packages', 'Deletes the project', 'Creates a Git repository', 'Starts a database', 'npm install reads package.json and downloads the project\'s dependencies into the node_modules folder.'],
      ['What is an environment variable?', 'A named value that programs can read', 'A folder', 'A function', 'A colour setting', 'Environment variables are named values that programs read to change behavior, such as PATH or API_URL, without editing the code.'],
    ],
  ],

  // Testing JavaScript Apps
  '16': [
    [
      ['What does a unit test check?', 'One small piece of code in isolation', 'The whole network', 'The design', 'Server hardware', 'A unit test runs one small piece of code, such as a function, in isolation and checks its result, so failures are easy to locate.'],
      ['What is mocking?', 'Replacing a real dependency with a controlled fake', 'Making fun of code', 'Deleting tests', 'Running tests twice', 'A mock replaces a real dependency, such as a network call, with a controlled fake, so the test is fast and predictable.'],
    ],
    [
      ['What is the best way to find elements in component tests?', 'By role or accessible text, like a user would', 'By random class names', 'By pixel position', 'By file name', 'Querying by role or accessible text mirrors how users and assistive tools find things, so tests survive style changes.'],
      ['How do component tests imitate a click?', 'With a user-event or fireEvent helper', 'By editing the HTML', 'By restarting the app', 'By reading the console', 'Helpers such as userEvent.click or fireEvent.click trigger the same events a real click would, so you can test behavior.'],
    ],
    [
      ['What does test coverage measure?', 'The share of code run by your tests', 'How fast tests run', 'How many people use the app', 'The size of the bundle', 'Coverage reports the percentage of lines or branches your tests run. High coverage helps but does not prove the tests are good.'],
      ['What does test-driven development start with?', 'Writing a failing test', 'Deploying', 'Writing documentation', 'Refactoring', 'Test-driven development starts with a failing test that describes the behavior, then you write code to pass it, then refactor.'],
    ],
  ],

  // Deploy a Web App
  '17': [
    [
      ['What does npm run build produce?', 'Optimized files ready for production', 'A new Git repository', 'A database', 'A test report', 'npm run build compiles and minifies your app into optimized static files, ready to upload to a host.'],
      ['Where should API keys and settings live?', 'In environment variables, not in the source code', 'In a public README', 'In the HTML title', 'In a CSS comment', 'Keep configuration and secrets in environment variables, so they are not committed to Git and can differ between environments.'],
    ],
    [
      ['Which of these hosts static websites?', 'Netlify, Vercel or GitHub Pages', 'Git', 'npm', 'ESLint', 'Netlify, Vercel and GitHub Pages all host static sites and can build them from a Git repository.'],
      ['What does HTTPS provide?', 'An encrypted connection', 'Faster images', 'Free hosting', 'Automatic tests', 'HTTPS encrypts traffic between the browser and the server, protecting data from being read or changed in transit.'],
    ],
    [
      ['What is continuous deployment?', 'Automatically publishing each time you push', 'Deploying once a year', 'Copying files by hand', 'Deleting old versions', 'Continuous deployment builds and publishes automatically whenever new code is pushed, so releases are quick and repeatable.'],
      ['What is a rollback?', 'Returning to a previous working version', 'Deleting the repository', 'Renaming a branch', 'Compressing assets', 'A rollback restores the previous working version, which is the fast fix when a release causes problems.'],
    ],
  ],

  // Web Security Basics
  '18': [
    [
      ['What is cross-site scripting (XSS)?', 'Injecting malicious scripts into pages other users view', 'Copying a website\u2019s design', 'Slow page loads', 'Using too many scripts', 'In XSS an attacker gets their script to run in other users\' browsers, for example through unescaped comments, to steal data or act as the user.'],
      ['What best prevents SQL injection?', 'Parameterized queries', 'Longer table names', 'Hiding the database file', 'Using more indexes', 'Parameterized queries keep user input separate from SQL code, so input cannot change the structure of the query.'],
    ],
    [
      ['How should passwords be stored?', 'As salted hashes made with a slow algorithm', 'As plain text', 'As Base64', 'In a cookie', 'Store a salted hash made with a slow algorithm such as bcrypt, scrypt or PBKDF2, so stolen hashes are expensive to crack.'],
      ['Which cookie flag stops JavaScript from reading the cookie?', 'HttpOnly', 'SameSite=None', 'Expires', 'Path', 'HttpOnly cookies cannot be read by JavaScript, which limits the damage if an XSS bug exists.'],
    ],
    [
      ['What does "least privilege" mean?', 'Give accounts only the access they need', 'Give admins every right', 'Give everyone read access', 'Remove all passwords', 'Least privilege means each account or service gets only the access it needs, which limits the damage if it is compromised.'],
      ['Why validate input?', 'To make sure data is what you expect before using it', 'To make forms longer', 'To speed up the server', 'To hide errors from developers', 'Validating input checks its type, length and format before use, which blocks many injection and logic bugs.'],
    ],
  ],
}

export function hasQuiz(courseNumber) {
  return Array.isArray(quizBank[courseNumber])
}
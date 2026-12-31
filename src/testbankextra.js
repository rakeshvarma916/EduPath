// 6 more questions per course (2 per milestone), added to the 6 in quizBank.js
// to make a 12-question test. Same layout:
// [question, correct answer, wrong 1, wrong 2, wrong 3, explanation]
export const extraBank = {
 "01": [
  [
   [
    "Which HTML element should hold the single main heading of a page?",
    "<h1>",
    "<header>",
    "<title>",
    "<strong>",
    "<h1> is the top-level heading and a page normally has one. <title> sets the browser tab text, not a visible heading."
   ],
   [
    "Which input type hides the characters as the user types?",
    "type=\"password\"",
    "type=\"hidden\"",
    "type=\"secret\"",
    "type=\"mask\"",
    "type=\"password\" masks what is typed. hidden does not display the field at all, and secret and mask are not valid types."
   ]
  ],
  [
   [
    "Which CSS rule turns an element into a flex container?",
    "display: flex",
    "position: flex",
    "flex: container",
    "layout: flex",
    "display: flex makes the element a flex container, so its children can be aligned and spaced along a row or column."
   ],
   [
    "Which unit is relative to the root font size?",
    "rem",
    "px",
    "pt",
    "cm",
    "rem scales with the root element's font size, so text and spacing grow when a user raises their default font size. px is a fixed unit."
   ]
  ],
  [
   [
    "Which CSS rule creates a layout of rows and columns at the same time?",
    "display: grid",
    "float: both",
    "display: inline",
    "position: table",
    "CSS Grid lays items out in two dimensions. Flexbox arranges items along one direction at a time."
   ],
   [
    "Why test a page at several screen sizes?",
    "To find layouts that break at certain widths",
    "To make the page load faster",
    "To reduce the HTML size",
    "To change the font",
    "A layout that looks fine on one width can overflow or overlap on another, so checking several sizes catches problems before users do."
   ]
  ]
 ],
 "02": [
  [
   [
    "What does 5 === \"5\" evaluate to?",
    "false",
    "true",
    "undefined",
    "NaN",
    "=== compares value and type without converting. A number and a string are different types, so the result is false. Loose == would give true."
   ],
   [
    "Which loop always runs its body at least once?",
    "do...while",
    "for",
    "while",
    "for...of",
    "A do...while loop runs the body first and checks the condition afterwards, so the body runs at least once."
   ]
  ],
  [
   [
    "What does [1, 2, 3].reduce((sum, n) => sum + n, 0) return?",
    "6",
    "[1, 2, 3]",
    "0",
    "123",
    "reduce combines items into a single value. Starting from 0 it adds 1, 2 and 3 to give 6."
   ],
   [
    "What does \"scope\" mean in JavaScript?",
    "The part of the code where a variable can be used",
    "The size of an array",
    "A kind of loop",
    "A type of function",
    "Scope decides where a variable is visible. let and const are limited to the block where they are declared."
   ]
  ],
  [
   [
    "Which method returns the first element that matches a CSS selector?",
    "document.querySelector",
    "document.getAll",
    "document.findCSS",
    "window.select",
    "querySelector returns the first matching element. querySelectorAll returns every match."
   ],
   [
    "Which property sets the text shown inside an element?",
    "textContent",
    "innerValue",
    "htmlText",
    "content",
    "textContent sets or reads an element's text. It is safer than innerHTML because it never treats text as HTML."
   ]
  ]
 ],
 "03": [
  [
   [
    "How do you render a list of items in JSX?",
    "Use array.map() to return elements",
    "Put a for loop inside the JSX tags",
    "Write each item with if statements",
    "Use a CSS list",
    "JSX holds expressions, so items.map(...) returns an array of elements to render. A for statement cannot sit inside JSX."
   ],
   [
    "What must a React component name start with?",
    "A capital letter",
    "A number",
    "An underscore",
    "A lowercase letter",
    "Names starting with a capital letter are treated as components. Lowercase names are treated as built-in HTML tags."
   ]
  ],
  [
   [
    "Why call setCount(count + 1) instead of changing count directly?",
    "Direct changes do not tell React to re-render",
    "It is shorter",
    "count is a string",
    "It saves memory",
    "React only re-renders when a state setter is called. Changing the variable directly updates nothing on screen."
   ],
   [
    "When does useEffect(() => {...}, []) run?",
    "Once after the first render",
    "On every render",
    "Before the first render",
    "Only when state changes",
    "An empty dependency array means the effect has no dependencies, so it runs once after the component first renders. It is often used to fetch data."
   ]
  ],
  [
   [
    "How do you show a section only when a condition is true?",
    "Conditional rendering such as {isOpen && <Panel />}",
    "Writing display:none in JavaScript",
    "Deleting the component file",
    "Using a for loop",
    "In JSX you can use &&, a ternary or an if statement before the return to decide what to render."
   ],
   [
    "Where is data usually fetched in a function component?",
    "Inside useEffect",
    "Inside the JSX return",
    "In the CSS file",
    "In the component name",
    "Fetching is a side effect, so it belongs in useEffect (or a data library), not in the render itself, which should stay pure."
   ]
  ]
 ],
 "04": [
  [
   [
    "What does git clone do?",
    "Copies a remote repository to your computer",
    "Creates a branch",
    "Deletes history",
    "Merges two branches",
    "git clone downloads the whole repository with its history and sets up the remote called origin."
   ],
   [
    "What is a repository?",
    "A project folder whose history Git tracks",
    "A single commit",
    "A GitHub account",
    "A branch name",
    "A repository holds your project's files plus the full history of changes that Git records."
   ]
  ],
  [
   [
    "What does git merge do?",
    "Combines another branch's changes into the current branch",
    "Deletes a branch",
    "Uploads commits",
    "Lists branches",
    "git merge brings the commits of another branch into the branch you are on."
   ],
   [
    "What is a merge conflict?",
    "Two branches changed the same lines in different ways",
    "A network error",
    "A missing remote",
    "A deleted repository",
    "When Git cannot decide which change to keep, it marks the file with conflict markers. You edit it, then add and commit the result."
   ]
  ],
  [
   [
    "What belongs in a README?",
    "What the project is and how to run it",
    "Passwords",
    "Only the licence number",
    "Compiled files",
    "A README introduces the project: what it does, how to install and run it, and how to contribute. Never put secrets in it."
   ],
   [
    "Which command downloads new commits from the remote and merges them?",
    "git pull",
    "git push",
    "git init",
    "git add",
    "git pull fetches new commits from the remote and merges them into your current branch."
   ]
  ]
 ],
 "05": [
  [
   [
    "Which of these is a valid Python variable name?",
    "total_price",
    "2total",
    "total-price",
    "total price",
    "Names can use letters, digits and underscores, but cannot start with a digit or contain hyphens or spaces."
   ],
   [
    "Which loop is best for going through every item in a list?",
    "for",
    "if",
    "try",
    "def",
    "A for loop visits each item in a sequence one by one: for item in items."
   ]
  ],
  [
   [
    "How do you add an item to the end of a list?",
    "append()",
    "push()",
    "add_last()",
    "insert_end()",
    "list.append(x) adds x to the end of the list. Python lists have no push method."
   ],
   [
    "What does the def keyword do?",
    "Starts a function definition",
    "Deletes a variable",
    "Starts a loop",
    "Imports a module",
    "def begins a function definition: its name, parameters and body."
   ]
  ],
  [
   [
    "What does import math do?",
    "Makes the math module available to use",
    "Installs Python",
    "Deletes a file",
    "Creates a variable",
    "import loads a module so you can use its functions, such as math.sqrt."
   ],
   [
    "Which mode opens a file for reading text?",
    "\"r\"",
    "\"w\"",
    "\"x\"",
    "\"d\"",
    "Mode \"r\" opens a file for reading. \"w\" overwrites the file and \"x\" creates a new one."
   ]
  ]
 ],
 "06": [
  [
   [
    "How does a Flask route accept POST requests?",
    "methods=[\"POST\"] in the route decorator",
    "By renaming the function",
    "It cannot",
    "By editing the HTML",
    "By default a route only accepts GET. Add methods=[\"POST\"] (or use @app.post) to accept POST."
   ],
   [
    "How do you read JSON sent by the frontend in Flask?",
    "request.get_json()",
    "request.read_html()",
    "flask.json_in",
    "jsonify(request)",
    "request.get_json() parses the JSON body of the request into Python data."
   ]
  ],
  [
   [
    "What is a primary key?",
    "A column that uniquely identifies each row",
    "A password column",
    "The first column only",
    "An encrypted column",
    "A primary key's value is unique for every row, so each record can be found and referenced reliably."
   ],
   [
    "Which SQL statement changes existing rows?",
    "UPDATE",
    "INSERT",
    "SELECT",
    "DROP",
    "UPDATE ... SET changes values in rows that already exist, usually with a WHERE clause to pick the rows."
   ]
  ],
  [
   [
    "Why close the database connection after a request?",
    "To free resources and avoid locked databases",
    "To delete the data",
    "To log the user out",
    "To speed up CSS",
    "Open connections hold resources and can lock SQLite. Closing them, or using a helper that does, keeps the app healthy."
   ],
   [
    "Why test the API together with the frontend?",
    "To confirm they agree on URLs, data shape and cookies",
    "To make the database larger",
    "To remove the need for CORS",
    "To compile Python",
    "Many bugs come from mismatched URLs, JSON fields or cookie settings, which only show up when both sides run together."
   ]
  ]
 ],
 "07": [
  [
   [
    "How do you sort rows from highest to lowest price?",
    "ORDER BY price DESC",
    "SORT price HIGH",
    "GROUP BY price",
    "WHERE price DESC",
    "ORDER BY sorts results, and DESC reverses the order so the highest value comes first."
   ],
   [
    "Which function adds up a numeric column?",
    "SUM()",
    "COUNT()",
    "TOTAL()",
    "ADD()",
    "SUM adds all the values in a column. COUNT counts rows and AVG gives the average."
   ]
  ],
  [
   [
    "What does a LEFT JOIN keep?",
    "All rows from the left table, plus matches from the right",
    "Only unmatched rows",
    "Only rows from the right table",
    "Only matching rows",
    "A LEFT JOIN returns every left-table row. Where there is no match on the right, the right-side columns are NULL."
   ],
   [
    "What is a subquery?",
    "A query nested inside another query",
    "A deleted table",
    "A faster index",
    "A backup",
    "A subquery is a SELECT inside another statement, used to produce a value or list for the outer query."
   ]
  ],
  [
   [
    "Which statement creates a new table?",
    "CREATE TABLE",
    "MAKE TABLE",
    "NEW TABLE",
    "ADD TABLE",
    "CREATE TABLE defines a table's name, columns and constraints."
   ],
   [
    "Why include a WHERE clause in UPDATE or DELETE?",
    "Without it every row is changed",
    "It makes the query shorter",
    "It is required for indexes",
    "It sorts the rows",
    "UPDATE or DELETE without WHERE affects every row in the table, so always filter to the rows you mean."
   ]
  ]
 ],
 "08": [
  [
   [
    "What format do most web APIs use to send data?",
    "JSON",
    "JPEG",
    "MP3",
    "EXE",
    "JSON is a lightweight text format of keys and values that nearly every language can read and write."
   ],
   [
    "Where can you inspect a request and its response in the browser?",
    "The DevTools Network tab",
    "The Elements tab",
    "The Sources tab",
    "The Lighthouse tab",
    "The Network tab lists each request with its method, status code, headers and response body."
   ]
  ],
  [
   [
    "What does async/await let you do?",
    "Write promise-based code that reads like normal steps",
    "Run code on the server",
    "Avoid all errors",
    "Style pages",
    "await pauses an async function until a promise settles, so asynchronous code can be written step by step."
   ],
   [
    "Why wrap a fetch call in try/catch?",
    "To handle network failures and show a message",
    "To make it run faster",
    "To skip the response",
    "To change the URL",
    "Network errors reject the promise. Catching them lets you show an error message instead of a broken page."
   ]
  ],
  [
   [
    "Which method is normally used to update an existing resource?",
    "PUT or PATCH",
    "GET",
    "OPTIONS",
    "CONNECT",
    "PUT replaces a resource and PATCH changes part of it. GET must never change data."
   ],
   [
    "What should an API return when the input is invalid?",
    "A 400 status with a clear error message",
    "A 200 status with an empty page",
    "A 500 status",
    "Nothing",
    "400 Bad Request tells the client the input was wrong, and a clear message helps them fix it. 500 means the server itself failed."
   ]
  ]
 ],
 "09": [
  [
   [
    "Which method shows the first rows of a DataFrame?",
    "head()",
    "first()",
    "top()",
    "start()",
    "df.head() shows the first five rows by default, a quick way to check that data loaded correctly."
   ],
   [
    "How do you select the column \"age\" from df?",
    "df[\"age\"]",
    "df.get_age",
    "df(age)",
    "df->age",
    "df[\"age\"] returns that column as a Series. Use a list of names to get several columns."
   ]
  ],
  [
   [
    "What does dropna() do?",
    "Removes rows with missing values",
    "Fills missing values with zero",
    "Counts missing values",
    "Sorts the data",
    "dropna removes rows (or columns) that contain missing values. fillna would replace them instead."
   ],
   [
    "Which function combines two DataFrames on a shared column?",
    "merge()",
    "split()",
    "sample()",
    "apply()",
    "merge joins DataFrames on matching key columns, like a SQL join."
   ]
  ],
  [
   [
    "Why make a chart during exploratory analysis?",
    "To spot patterns and outliers that numbers hide",
    "To make the data smaller",
    "To delete missing rows",
    "To rename columns",
    "Plots reveal trends, clusters and unusual values quickly, which guides what to analyse next."
   ],
   [
    "What is a good way to share your analysis?",
    "A notebook with code, results and short explanations",
    "A screenshot of one number",
    "Only the raw CSV",
    "A zip of random files",
    "A notebook keeps code, output and notes together, so others can follow and rerun your reasoning."
   ]
  ]
 ],
 "10": [
  [
   [
    "Which chart compares values across categories?",
    "Bar chart",
    "Line chart",
    "Histogram",
    "Heatmap",
    "Bars of different lengths make it easy to compare amounts between categories."
   ],
   [
    "Which chart shows the relationship between two numeric variables?",
    "Scatter plot",
    "Pie chart",
    "Bar chart",
    "Table",
    "Each point of a scatter plot has an x and a y value, so clusters and trends between the two variables are visible."
   ]
  ],
  [
   [
    "Which chart suits showing parts of a whole with only a few categories?",
    "Pie or stacked bar chart",
    "Scatter plot",
    "Histogram",
    "Line chart",
    "Pie and stacked bar charts show shares of a total, but they only work well with a handful of categories."
   ],
   [
    "Why consider colour-blind readers when choosing colours?",
    "Some colour combinations look the same to them",
    "Colours print slowly",
    "Charts need fewer colours",
    "It improves accuracy",
    "Red and green, for example, can look alike. Use contrast, labels or patterns, not colour alone."
   ]
  ],
  [
   [
    "What does plt.subplots() create?",
    "A figure with one or more axes",
    "A CSV file",
    "A legend",
    "A colour map",
    "subplots returns a figure and axes so you can place several charts side by side."
   ],
   [
    "Which format keeps a chart sharp at any size?",
    "SVG or PDF",
    "Low-quality JPEG",
    "GIF",
    "BMP",
    "SVG and PDF are vector formats that scale without blurring. PNG is a good bitmap choice for the web."
   ]
  ]
 ],
 "11": [
  [
   [
    "What are features in machine learning?",
    "The input variables used to make a prediction",
    "The predicted values",
    "The model files",
    "The test results",
    "Features are the measurable inputs, like age or price, that the model uses to predict the label."
   ],
   [
    "What does gradient descent do?",
    "Adjusts parameters step by step to reduce the loss",
    "Splits the data",
    "Removes outliers",
    "Plots the data",
    "It moves the model's parameters in the direction that lowers the loss, repeating until the loss stops improving."
   ]
  ],
  [
   [
    "Which task is regression?",
    "Predicting a house price",
    "Deciding spam or not spam",
    "Grouping similar customers",
    "Recognising a face",
    "Regression predicts a continuous number such as a price. Spam detection is classification."
   ],
   [
    "What is a decision tree?",
    "A model that splits data using a series of questions",
    "A type of chart",
    "A database index",
    "A data format",
    "A decision tree asks yes/no questions about features, following branches until it reaches a prediction."
   ]
  ],
  [
   [
    "What does a confusion matrix show?",
    "Counts of true and false positives and negatives",
    "The training time",
    "The feature names",
    "The learning rate",
    "It tabulates correct and incorrect predictions for each class, so you can see which mistakes the model makes."
   ],
   [
    "What is feature engineering?",
    "Creating or transforming inputs to help the model learn",
    "Deleting the labels",
    "Training for more epochs",
    "Choosing a laptop",
    "Good features, such as ratios, dates split into parts or encoded categories, often improve a model more than switching algorithms."
   ]
  ]
 ],
 "12": [
  [
   [
    "What is a layer in a neural network?",
    "A group of neurons that processes inputs together",
    "A saved file",
    "A dataset split",
    "A loss function",
    "Layers stack: each takes the previous layer's outputs, applies weights and an activation, and passes the results on."
   ],
   [
    "What do the weights in a network represent?",
    "Learned numbers that scale each input",
    "The dataset size",
    "The batch count",
    "The labels",
    "Weights are the parameters the network adjusts during training to improve its predictions."
   ]
  ],
  [
   [
    "What is an epoch?",
    "One full pass through the training data",
    "One batch",
    "One layer",
    "One prediction",
    "After one epoch every training example has been seen once. Training usually takes many epochs."
   ],
   [
    "What can happen if the learning rate is too high?",
    "Training can overshoot and fail to converge",
    "Training becomes perfect",
    "The model shrinks",
    "Nothing changes",
    "Large steps can jump past the best weights, making the loss bounce around or grow."
   ]
  ],
  [
   [
    "What is a word embedding?",
    "A vector of numbers that represents a word's meaning",
    "A spelling check",
    "A compressed file",
    "A font",
    "Embeddings place words in a space where similar meanings are close together, which text models use as input."
   ],
   [
    "How do you check that a trained network is any good?",
    "Evaluate it on data it never saw during training",
    "Look only at training accuracy",
    "Count the layers",
    "Check the file size",
    "Only performance on unseen data shows whether the model generalizes."
   ]
  ]
 ],
 "13": [
  [
   [
    "How do you type a variable as a number?",
    "let age: number",
    "let age = number()",
    "number age",
    "let age as number",
    "TypeScript adds a colon and the type after the variable name: let age: number."
   ],
   [
    "What is type inference?",
    "TypeScript working out a type from the value",
    "Converting types at runtime",
    "Deleting types",
    "Importing types",
    "When you write let n = 5, TypeScript infers number without an annotation."
   ]
  ],
  [
   [
    "What does a ? after a property name mean in an interface?",
    "The property is optional",
    "The property is private",
    "The property is a number",
    "The property is deleted",
    "name?: string means the property may be missing."
   ],
   [
    "What does the Partial<T> utility type do?",
    "Makes every property of T optional",
    "Removes all properties",
    "Makes properties required",
    "Copies methods only",
    "Partial<T> builds a type where all properties of T are optional, which is useful for update objects."
   ]
  ],
  [
   [
    "What must you do before using a value of type unknown?",
    "Narrow its type with a check",
    "Nothing",
    "Add a semicolon",
    "Cast it to any",
    "unknown is the safe version of any: you must narrow it, for example with typeof, before using it."
   ],
   [
    "Why install @types packages?",
    "They give type information for JavaScript libraries",
    "They make libraries faster",
    "They add CSS",
    "They remove bugs automatically",
    "Many JavaScript libraries ship without types, and @types packages supply declarations so TypeScript can check how you use them."
   ]
  ]
 ],
 "14": [
  [
   [
    "Which attribute links a label to its input?",
    "for (htmlFor in React)",
    "name",
    "class",
    "href",
    "The label's for attribute matches the input's id, so clicking the label focuses the field and screen readers announce it."
   ],
   [
    "Which element should wrap a page's main content?",
    "<main>",
    "<div>",
    "<aside>",
    "<footer>",
    "<main> marks the primary content so assistive tools can jump to it. A page should have one."
   ]
  ],
  [
   [
    "Which keys activate a focused button?",
    "Enter or Space",
    "Escape",
    "Tab",
    "F5",
    "Native buttons respond to Enter and Space. Custom controls must add this behaviour themselves."
   ],
   [
    "Where should focus go when a modal dialog opens?",
    "Into the dialog",
    "Stay on the page behind",
    "To the browser address bar",
    "To the footer",
    "Moving focus into the dialog, and returning it on close, keeps keyboard and screen reader users in context."
   ]
  ],
  [
   [
    "Which tools check accessibility automatically?",
    "Lighthouse or axe",
    "Git",
    "npm",
    "Prettier",
    "Lighthouse and axe flag many issues, such as missing labels or low contrast, but they cannot find everything, so test manually too."
   ],
   [
    "Why test with a screen reader?",
    "To hear what users who rely on one actually experience",
    "To check page speed",
    "To validate CSS",
    "To reduce image size",
    "Automated tools miss problems like confusing reading order or unclear labels that you only notice by listening."
   ]
  ]
 ],
 "15": [
  [
   [
    "Which command prints the current directory?",
    "pwd",
    "cwd -show",
    "where",
    "dir -here",
    "pwd prints the working directory, the folder you are currently in."
   ],
   [
    "Which command makes a new folder?",
    "mkdir",
    "newdir",
    "touch",
    "mf",
    "mkdir creates a directory. touch creates an empty file."
   ]
  ],
  [
   [
    "What does > do in a command?",
    "Sends the output into a file",
    "Compares numbers",
    "Pipes to the next command",
    "Starts a comment",
    "command > file writes the command's output to the file, replacing its contents. >> appends instead."
   ],
   [
    "Which command shows the contents of a text file?",
    "cat",
    "echo",
    "cd",
    "chmod",
    "cat prints a file to the terminal. less lets you scroll through longer files."
   ]
  ],
  [
   [
    "What does a package manager such as pip or npm do?",
    "Installs and updates libraries for your project",
    "Writes your code",
    "Hosts your site",
    "Edits images",
    "Package managers download libraries and their dependencies and record the versions used."
   ],
   [
    "What is the best first step with a long error message?",
    "Read from the top and look for the file and line number",
    "Ignore it",
    "Delete the project",
    "Restart the computer",
    "Error output usually names the problem and where it happened, which is the fastest clue to a fix."
   ]
  ]
 ],
 "16": [
  [
   [
    "What is an assertion in a test?",
    "A check that a result matches what you expect",
    "A comment",
    "A loop",
    "A package",
    "Assertions such as expect(result).toBe(5) fail the test when the actual result is different."
   ],
   [
    "What does watch mode do?",
    "Re-runs tests when files change",
    "Plays a video",
    "Deletes failing tests",
    "Deploys the app",
    "Watch mode gives quick feedback by re-running the affected tests each time you save."
   ]
  ],
  [
   [
    "What should a component test check?",
    "What the user sees and can do",
    "The names of internal variables",
    "The order of imports",
    "The CSS file size",
    "Testing behaviour rather than implementation keeps tests useful when you refactor."
   ],
   [
    "How do you test code that waits for data?",
    "Use async helpers such as findBy or waitFor",
    "Add a long fixed delay",
    "Skip the test",
    "Run it once only",
    "Async helpers wait until the UI updates, without slow fixed delays that make tests flaky."
   ]
  ],
  [
   [
    "What does continuous integration do?",
    "Runs your tests automatically on every push",
    "Writes tests for you",
    "Deploys without tests",
    "Only formats code",
    "CI servers run the test suite on each change, catching breakages before they reach production."
   ],
   [
    "What is usually not worth testing?",
    "The internals of third-party libraries",
    "Your own business logic",
    "Edge cases",
    "Important user flows",
    "Library authors test their own code. Spend your effort on your logic and user flows."
   ]
  ]
 ],
 "17": [
  [
   [
    "Why check a production build locally before publishing?",
    "To catch problems that only appear in the build",
    "To make it bigger",
    "To remove Git",
    "To skip testing",
    "Build output can behave differently from the dev server, for example with file paths or missing environment variables."
   ],
   [
    "Which tool shows what makes a bundle large?",
    "A bundle analyzer",
    "A spell checker",
    "A debugger",
    "A formatter",
    "Bundle analyzers visualize which modules take up space so you can remove or lazy-load them."
   ]
  ],
  [
   [
    "What does connecting a repository to a host do?",
    "Lets the host build and publish when you push",
    "Copies the repo to your phone",
    "Encrypts the repo",
    "Deletes branches",
    "The host watches the repository and runs your build command on each push."
   ],
   [
    "What does a custom domain do?",
    "Serves your site at your own web address",
    "Speeds up the code",
    "Adds tests",
    "Changes the framework",
    "You point DNS records for your domain at the host so visitors can use a memorable address."
   ]
  ],
  [
   [
    "What is a preview deployment?",
    "A temporary live copy of a branch or pull request",
    "A backup",
    "A test database",
    "A paid plan",
    "Preview deployments let you and reviewers try changes at a real URL before merging."
   ],
   [
    "What is useful to monitor after deploying?",
    "Errors and performance reported by real users",
    "Your commit messages",
    "The size of your keyboard",
    "The colour theme",
    "Error tracking and performance data show problems that did not appear during testing."
   ]
  ]
 ],
 "18": [
  [
   [
    "What is CSRF?",
    "Tricking a logged-in user's browser into sending an unwanted request",
    "Slow database queries",
    "A password hash",
    "A kind of cookie",
    "CSRF abuses a user's active session. Defences include CSRF tokens and SameSite cookies."
   ],
   [
    "What is broken access control?",
    "Users can reach data or actions they should not",
    "A broken keyboard",
    "A slow server",
    "A missing logo",
    "If the server does not check permissions, users can open other people's records, for example by changing an ID in the URL."
   ]
  ],
  [
   [
    "Why use rate limiting on sign-in?",
    "To slow down password guessing",
    "To speed up pages",
    "To store passwords",
    "To remove cookies",
    "Limiting attempts makes brute-force guessing impractical."
   ],
   [
    "Which setting helps force browsers to use HTTPS?",
    "Strict-Transport-Security",
    "Content-Length",
    "Accept",
    "Cache-Control",
    "HSTS tells browsers to connect only over HTTPS for a period of time."
   ]
  ],
  [
   [
    "Why keep dependencies up to date?",
    "Old versions may contain known vulnerabilities",
    "Newer versions are always smaller",
    "It removes the need for tests",
    "It changes the licence",
    "Attackers target known flaws, so updating (and running audit tools) closes them."
   ],
   [
    "What belongs on a short security checklist?",
    "HTTPS, hashed passwords, input validation and access checks",
    "Only a logo",
    "Longer variable names",
    "More comments",
    "A checklist makes sure the basics are not forgotten before each release."
   ]
  ]
 ]
}
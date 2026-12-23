# Installing Python and Setting Up
> Putting Python on your own computer, running your first file, and keeping every project's packages separate.
---
You buy a new gas stove. It's still standing in its box, and you want to cook *now*. Fifteen dull minutes with the hose and the cylinder, and after that you'll never think about it again. This chapter is those fifteen minutes.

## Install Python
You can follow these notes without installing anything. But when you build your own projects, you'll want Python on your computer.

**Windows.** Download the installer from python.org. On the first screen, tick **Add python.exe to PATH**, and only then press Install.

**Mac.** Download the installer from python.org, or use `brew install python` if you have Homebrew.

**Linux.** It's usually there already. On Ubuntu, `sudo apt install python3 python3-venv` gives you everything.

Now check. Open a **new** terminal and type:

```bash
python3 --version
```

On Windows, type `python --version`. You should see a number such as `Python 3.12.4`. Anything from 3.10 up is fine for these notes.

### What PATH means
When you type `python`, the computer looks for a program with that name in a list of folders. That list is called **PATH**. If Python's folder isn't in the list, you see "python is not recognized", even though Python is installed.

::: class
You ask for "Ramesh" at the school gate. The guard checks only the list in his hand. Ramesh may be sitting in class right now, but if his name isn't on the list, the guard says there's nobody like that.
:::

::: mistake
Installing Python on Windows without ticking "Add python.exe to PATH". The simplest fix is to run the installer again, choose **Modify**, and tick it.
:::

## Your editor: VS Code
You could write Python in Notepad. A code editor colours your code, points at mistakes and runs the file for you. VS Code is free and works everywhere.

1. Install VS Code from code.visualstudio.com.
2. Open Extensions on the left and install **Python** by Microsoft.
3. Make a folder called `python-practice`, and open it with File, Open Folder.
4. Create a file called `hello.py`, write one print line, and press the Run button at the top right.

| Tool | Good for |
|---|---|
| VS Code | Nearly everything, and light enough for an older laptop |
| PyCharm | Big Python projects. It needs more memory |
| Jupyter Notebook | Data work, where you run one small piece at a time and see charts in between |

::: mistake
Naming your own file `random.py` or `math.py`. When you write `import random`, Python finds **your** file first and everything breaks in a strange way. Give files names that aren't already Python modules.
:::

## Packages and pip
Python comes with a lot built in. The rest of the world's code is at **PyPI**, a public store with hundreds of thousands of packages. **pip** is the tool that brings them to you.

```bash
python3 -m pip install requests
```

Then you can use it in a program:

```python
import requests

reply = requests.get("https://api.github.com")
print(reply.status_code)
```

| Command | What it does |
|---|---|
| `python3 -m pip install requests` | Installs a package |
| `python3 -m pip install requests==2.32.0` | Installs one exact version |
| `python3 -m pip list` | Shows what is installed |
| `python3 -m pip uninstall requests` | Removes it |

Why `python3 -m pip` and not just `pip`? A computer can have several Pythons. This way you know for sure which one gets the package.

::: mistake
Copying an install command without reading the name. Bad people publish packages with names that look like famous ones, such as `reqeusts`. Check the spelling before you press Enter.
:::

## Virtual environments: one box per project
Project A was made last year and needs version 1 of a package. Project B is new and needs version 2. Both can't be installed in the same place.

A **virtual environment** gives every project its own private set of packages.

@art flow
{"items":[["Your computer's Python","Shared by everything. Leave it clean"],["college-site / .venv","django 4"],["ai-project / .venv","django 5, pandas"]],"plain":true}
Each project has its own box. What you install in one can't disturb the other.
@end

::: class
At home everyone shares one fridge, and someone always finishes your curd. In a hostel with a small fridge in each room, nobody touches yours. A virtual environment is the small fridge.
:::

Make one inside your project folder:

```bash
python3 -m venv .venv
```

Switch it on. This is different on each system:

```bash
# Mac and Linux
source .venv/bin/activate

# Windows, in PowerShell
.venv\Scripts\Activate.ps1
```

Your prompt now starts with `(.venv)`. From here, `pip install` puts packages in this box only. Type `deactivate` to step out.

### A "stupid" question: do I break something if I install it wrong?
No. The worst that happens is two Pythons on one computer, and that's true of nearly everybody. If all goes wrong, delete the project's environment and make it again. That's what it's for.

::: remember
A new terminal starts outside the box. If Python says "No module named requests" and you're sure you installed it, look for `(.venv)` at the start of the line first.
:::

On Windows, PowerShell may refuse to run the activate script. Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, and answer Y.

## requirements.txt: the shopping list
You want to give your project to a friend. You don't send the `.venv` folder: it's large, and it only works on your computer. You send a list.

```bash
python3 -m pip freeze > requirements.txt
```

The file looks like this:

```text
fastapi==0.115.0
requests==2.32.3
```

Your friend makes their own environment, and then:

```bash
python3 -m pip install -r requirements.txt
```

Same packages, same versions, on any computer. If you use Git, add `.venv/` to `.gitignore` so the box never goes to GitHub.

## Practice
::: try Write the full set of commands to start a new project called `marks` with its own environment.
```bash
mkdir marks
cd marks
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install requests
python3 -m pip freeze > requirements.txt
```
:::
::: ask Your friend sends you a project with a `.venv` folder inside, and it doesn't work. Why?
A virtual environment stores full folder addresses from the computer it was made on. Delete it, make a fresh one, and install from `requirements.txt`.
:::
::: ask Why not install everything in the main Python?
Two projects may need different versions of the same package. One shared place can hold only one version, so fixing the first project breaks the second.
:::

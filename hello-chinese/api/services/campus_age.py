"""Age in months for Silver Spring enrollment and trial requests."""


def month_age_label(data, campus):
    months = data["ageMonths"]
    if campus != "silver-spring" or "age" in data or type(months) is not int or not 6 <= months <= 36:
        raise ValueError("Invalid age in months.")
    # Share one explicit unit across the existing Age columns and trial receipt.
    return f"{months} months"

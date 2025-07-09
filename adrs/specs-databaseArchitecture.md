# Specification documents - Database Architecture
### Created 07/08/2025
This is how each developer, mainly backend, should interact with the database

## Contents
- databaseDocumentSpecs.pdf
- Databases Used & Purpose


### databaseDocumentSpecs.pdf
- This is a document that I created while watching mongodb's course on 
mongodb integration with node.js.
- This should make it easier to manage the database in the long run and make it
scalable.
- If anyone would like to change it, please let me know your suggestions.

### Databases Used & Purpose
- mongodb
    - Used for data storage because of its scalability and managability. Also
    used for its integration with popular networks, allowing for easier 
    integration.
- Firebase
    - Used for authentication and possibly for storage. 
    - If used for data storage, please follow the same guidelines listed in
    databaseDocumentSpecs.pdf to make sure data storage is consistent across
    databases.
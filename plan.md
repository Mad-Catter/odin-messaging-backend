Database needs {
    profile {
        id
        Username unique
        desc
        super optional: profile background pic
        Profile pic?
        conversations
        messages
        last request to server: timestamp
    }
    conversation {
        id
        main profile
        profile b
        optional more profiles?
        messages
        last accesed: timestamp
        unread {
            count of messages that have been sent since last access.
            if more than 50 unread, just put 50+?
        }
    }
    messages {
        id
        from: user,
        to: user,
        conversation
        text content
        timestamp
    }
}

Routes {
    index: {
        post login 
        post create account
    }
    home/:id {
        get list of conversations involving user
        get conversation and messages,
        post conversation:otherUserId
        /:conversation {
            get 50 messages {
                /conversation/query=skip=50 {
                    skip 50 more if max
                }
            }
            post message
        }
    }
    users {
        get user
        update user
        get users online

    }
}

frontend needs {
    if user scrolls up adding old messages on top of messages already loaded but also being able to add new messages to bottom of screen.
    maybe refreshing requests every 10 or so minutes?
}